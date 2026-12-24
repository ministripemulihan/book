// ============================================================
//  SERVICE WORKER -- app shell offline (BARU 7 Sep 2026, permintaan
//  operator: "coba dibuat offline semua"). TIDAK menyimpan daftar file
//  tetap (supaya tidak perlu diperbarui manual tiap kali "?v=..." di
//  index.html/present.html berubah) -- sebagai gantinya, file APA SAJA
//  yang berhasil diambil dari server (index.html, present.html,
//  css/js, font Google, pdf.js/mammoth dari CDN) OTOMATIS disimpan ke
//  cache begitu pertama kali dipakai (lihat fetch handler di bawah) --
//  kunjungan BERIKUTNYA tanpa internet tinggal dibaca dari cache itu.
//
//  YANG SENGAJA TIDAK PERNAH DICACHE (harus tetap online, atau gagal
//  apa adanya kalau offline -- BUKAN bug, lihat NEVER_CACHE_HOSTS):
//    - script.google.com / macros (Apps Script backend -- data live:
//      login, sinkron, AI chat, curhat, dst. Datanya BASAH/berubah-ubah,
//      tidak boleh "basi" dari cache).
//    - biblereader.online -- sesuai permintaan operator, TETAP online.
//    - docs.google.com / drive.google.com (Sheet CSV publik dipakai
//      sinkron Kidung/Alkitab/dll) -- selalu coba online dulu supaya
//      data terbaru; TAPI kalau gagal (offline), app SUDAH otomatis
//      pakai salinan lokal IndexedDB yang lama (lihat js/kidung.js dst,
//      itu logika APLIKASI, bukan Service Worker ini) -- jadi baris ini
//      cuma memastikan SW tidak ikut campur/menahan permintaan itu.
//    - youtube.com/ytimg.com/googlevideo.com (video YouTube -- streaming,
//      tidak mungkin & tidak perlu di-cache).
//    - soundcloud.com (widget SoundCloud, sama alasannya dengan YouTube).
//
//  CATATAN PENTING: Service Worker ini HANYA mem-percepat/meng-offline-
//  kan APLIKASINYA SENDIRI (HTML/CSS/JS/font) supaya bisa DIBUKA tanpa
//  internet. Ia TIDAK membuat fitur yang memang butuh server (login,
//  sinkron Drive, AI Chat, sinkron Kidung/Alkitab TERBARU, video
//  YouTube) tiba-tiba bisa jalan tanpa internet -- itu di luar
//  kemampuan apa pun (data live tetap perlu server live).
// ============================================================

// DINAIKKAN LAGI (10 Sep 2026, sesi ke-16 -- perbaikan bug efek suara
// baru "hanya bunyi cling" di komputer [present.html sekarang pakai
// ?v= juga], + dukungan efek dari link luar/Google Drive, + panel
// mandiri "🔊 Efek Suara Offline" di menu ⋮).
// DINAIKKAN LAGI (10 Sep 2026, sesi ke-15 -- opsi centang "🔊 Sertakan
// juga efek suara" di dialog Unduh Data Alkitab, js/app.js/js/soundfx.js).
// DINAIKKAN LAGI (10 Sep 2026, sesi ke-14 -- 14 efek suara MP3 rekaman
// baru ditambahkan ke js/soundfx.js + folder assets/sounds/ baru).
// DINAIKKAN LAGI (10 Sep 2026, dropdown pilihan peta online "Peta polos"
// vs "Peta + nama pulau" di tab 🗺️ Peta Interaktif -- index.html/
// css/style.css/js/presentation-studio.js). Wajib dinaikkan tiap ada
// perubahan css/js supaya perangkat yang sudah pernah buka versi LAMA
// offline-first (css/js dicache dengan strategi "cache dulu, perbarui
// diam-diam di latar belakang" -- lihat fetch handler di bawah) tidak
// "nyangkut" 1 kali muat lagi menampilkan berkas lama -- menaikkan angka
// ini membuat SEMUA cache versi lama otomatis dihapus (lihat blok
// "activate" di bawah) sehingga versi baru wajib diambil dari server
// begitu online, bukan menunggu revalidasi latar belakang. CATATAN buat
// operator: ini JUGA jalan keluar kalau ada laporan "fitur X sudah
// diperbaiki di kode tapi masih belum kelihatan di HP" -- itu 9 dari 10
// kali karena Service Worker/cache lama, BUKAN kodenya salah; menaikkan
// angka ini tiap deploy baru adalah cara memaksa HP ambil versi terbaru.
// DINAIKKAN LAGI (tambahan -- tombol "💾 Unduh Efek Suara ke HP Ini" baru
// di bagian bawah panel admin "🔊 Coba Efek Suara & Visual", index.html/
// js/effectpreview.js).
// DINAIKKAN LAGI (tambahan -- unduh efek suara satu-satu di
// js/soundfx.js downloadOne()/renderDownloadList(), dipakai dari
// index.html/js/effectpreview.js).
// DINAIKKAN LAGI (17 Sep 2026 -- game "🌱 Penciptaan" + latar animasi
// Layar Masuk: file BARU js/book-scene.js, css/book-scene.css,
// js/games/penciptaan.js, plus perubahan index.html/present.html/
// js/presentation-studio.js).
// DINAIKKAN LAGI (19 Sep 2026 -- perbaikan Slogan Karakter & Penciptaan tidak
// tampil di Layar 2 [present.html kurang memuat slogankarakter-data.js + kotak
// Slogan Karakter tidak pernah bisa disembunyikan], + tombol "Tampilan Awal"
// di kedua game: present.html, index.html, js/presentation-studio.js,
// js/games/penciptaan.js, js/games/slogankarakter.js).
// DINAIKKAN LAGI (19 Sep 2026 -- Audio Latar SoundCloud: present.html, index.html,
// js/presentation-studio.js, js/presentation.js, js/collections.js, js/app.js).
// DINAIKKAN LAGI (19 Sep 2026 -- Audio Latar dipindah ke js/bg-audio.js BARU, dimuat sebelum
// js/presentation-studio.js di index.html).
const CACHE_NAME = "book-vp-shell-v268"; // v268 (book338: warna logam Twibbon). v267 (book337: bingkai landscape, jam digeser, pilihan font & warna Twibbon). v266 (book336: Twibbon 3 mode, data Peta peserta digabung ke Sidoarjo). v265 (book335: Twibbon Polos, jam foto, pilihan verified). v264 (book334: Peta Immanuel 2 gambar, tanda verified BDI). v263 (book333: SPPN 2026 depan, denah kamar, revisi bus, tulisan & lokasi Twibbon). v262 (book332: satu tulisan lokasi dihapus dari bingkai Twibbon). v261 (book331: tombol Twibbon di halaman depan, 15 desain). v260 (book330: Twibbon 17 desain tanpa salah ketik). v259 (book329: Twibbon 25 desain, portrait & story, link /twibbon). v258 (book328: desain Twibbon 1 diperbaiki + 2 baru). v257 (book327: Twibbon SPPN). v256 (book326: Poster & Aset SPPN). v255 (book325: ringkasan Seluruh Indonesia). v254 (book324: Handout & Games Ayat offline, tema & font). v253 (book323: Tata Tertib, Games Ayat Hafalan). v252 (book322: SPPN untuk semua user, Handout). v251 (book321: baca tab Anggota + Lokasi Akomodasi). v250 (book320: daftar SPPN info lengkap, anggota kamar, jumlah per lokal/kota). v249 (book319). v248 (book318: form daftar bisa di-scroll, password awal kosong). v247 (book317: nomor HP dari Excel rekap). v246 (book316: SPPN tombol WhatsApp, pencarian, filter). v245 (book315: data peserta SPPN, tombol mata password). v193 (book269: lencana Penggembalaan 🟡 + status belum aktif). v192 (book268: URL Penggembalaan, ganti password wajib password lama + status di tab pengguna). v191 (book266: akun dengan password awal wajib menggantinya -- js/app.js, js/config.js). v190 (book265: perbaikan akses Penggembalaan + impor Excel). v189 (book264: menu 🐑 Penggembalaan Kaum Saleh 2027 -- js/gembalaan.js, css/gembalaan.css, apps-script/PenggembalaanCode.gs, index.html). Sebelumnya v188 (book263: TEMPLATE ACARA berbasis berkas assets/templates/ -- tema + 6 gambar pembuka SPPN di pojok kanan atas Aksi & Tema, acara baru/arsip tanpa coding -- js/presentation-studio.js, present.html, index.html). Sebelumnya v187 (book262: Alt+1 buka Studio tidak lagi membunyikan Bel Cepat ke-1 ("ting") -- js/shortcuts.js). Sebelumnya v186 (book261: video YouTube ikut utuh saat 🔗Bagikan (item membawa ytEmbeds) + tombol 📚 Ke Kumpulan Ayat di tab YouTube -- js/collections.js, js/presentation-studio.js, index.html). Sebelumnya v185 (book260: SoundCloud KHI -- link PRIBADI (/s-xxxx) diterjemahkan via oEmbed ke bentuk API + pesan jelas saat widget tidak merespons -- js/sclink.js, js/khi.js). Sebelumnya v184 (book259: kiriman Kumpulan Ayat ganda -- tombol 🧹 Hapus ganda / ❌ Tolak semua, cegah kirim ganda, Apps Script: kunci + timpa kiriman sama -- js/app.js, js/collections.js, apps-script/Code.gs). Sebelumnya v183 (book258: Kumpulan Ayat — slide link YouTube: Next ke-1 tampil di awal, Next ke-2 putar, Next ke-3 pindah slide; fokus keyboard dikembalikan dari iframe; PageDown/PageUp stylus juga jalan di Layar 2 — js/presentation-studio.js, present.html). Sebelumnya v182 (book257: pintasan Alt+1..7 Layar 2 [Alt+1 buka/tutup Studio, Alt+2 countdown, Alt+3 mulai/reset, Alt+4 stopwatch 00:00:00, Alt+5 mulai/jeda, Alt+6 jam analog besar, Alt+7 kembali ke Kumpulan Ayat] + 2 tema SPPN Putih/Oranye (pita & gelombang, font Ubuntu/Russo One) + 3 tombol gambar pembuka SPPN -- present.html, js/presentation-studio.js, js/presentation.js, index.html, assets/sppn/*). Sebelumnya v181 (book256: Timer -- ⚡ Timer Cepat (Ctrl+Alt+1/2/3: buka Layar 2 + standby 1 menit "Sesi Bagi Nikmat", mulai/jeda, hentikan; default bisa diganti), angka timer SUPER TEBAL, angka kecil di bawah judul disembunyikan, standby tidak berkedip, JARUM DETIK berputar di cincin -- present.html, js/presentation-studio.js, index.html). Sebelumnya v180 (book255: KHI -- saat layar penuh (⛶ KHI atau ⛶ header aplikasi) bilah tombol atas disembunyikan, tulisan tampil penuh, dibuka lewat ⚙️ -- js/khi.js, css/style.css, index.html). Sebelumnya v179 (book254: KHI -- 3 tombol play terpisah 🔊 Suara / 📺 YouTube / 🎧 SoundCloud per baris (kolom youtube & soundcloud di Sheet + menu tambah kolom), hanya satu bunyi, berhenti saat pindah ke Alkitab -- js/khi.js, js/app.js, css/style.css, apps-script/KataHariIniCode.gs, index.html). Sebelumnya v178 (book253: KHI -- sumber suara ke-2 SoundCloud (tombol 🎧 + bilah mini) + perbaikan ▶️ header tetap membaca KHI setelah pindah ke Alkitab -- js/khi.js, js/app.js, css/style.css, apps-script/KataHariIniCode.gs, index.html). Sebelumnya v177 (book252d: KHI -- stabilo kuning sinkron dengan suara, tidak maju sendiri; kalimat panjang dipecah -- js/khi.js, index.html). Sebelumnya v176 (book252c: KHI layar penuh HP -- bilah pengaturan disembunyikan, dibuka lewat tombol ⚙️ -- js/khi.js, css/style.css, index.html). Sebelumnya v175 (book252b: KHI -- kartu depan dibacakan SINGKAT sendiri, halaman baca dibacakan PANJANG sendiri -- js/khi.js, css/style.css, index.html). Sebelumnya v174 (book252: layar HP tetap menyala saat KHI/Alkitab dibacakan suara -- js/khi.js, js/app.js, index.html). Sebelumnya v173 (book251: Kata-kata Hari Ini -- bookmark per akun + data pusat dihapus ikut hilang, Apps Script menu Cek Template tanpa error, header Studio tidak terpotong + A-/A+ huruf Studio -- js/khi.js, js/settings.js, js/presentation-studio.js, css/style.css). Sebelumnya v172 (book250d: gambar saat Timer selesai -- pengaturan bisa dilipat dengan segitiga ▸/▾, latar bisa mati / warna pastel / emas 24K / pilih sendiri + tebal 0-90% -- js/fun-fx.js, index.html, present.html). Sebelumnya v171 (book250c: Timer -- tombol MULAI/JEDA di Layar 2 bisa diklik, durasi sampai 99:59:59 tampil J:MM:SS, kolom Custom terima 1:30 / 30:00:00 -- js/presentation-studio.js, present.html, index.html). Sebelumnya v170 (book250b: gambar upload -- putar searah/BERLAWANAN jarum jam, zoom besar-kecil saat memantul, gambar saat Timer selesai bisa MEMANTUL/jatuh-mantul -- js/fun-fx.js, index.html, present.html). Sebelumnya v169 (book250: Kata-kata Hari Ini -- tanda TERAKHIR DIBACA, tombol ▶️/⏸ + ⛶ LAYAR PENUH + ☰ pilih kata-kata di bilah baca, daftar pilih sesuai JADWAL TAYANG WIB -- js/khi.js, css/style.css, index.html). Sebelumnya v168 (book249: 🖼️ gambar upload memantul keliling layar [tegak/berputar searah jarum jam, tersimpan sekali upload] + gambar saat Timer/Jam Target selesai -- js/fun-fx.js, js/presentation-studio.js, present.html, index.html). Sebelumnya v167 (book248: KHI -- stabilo per KATA + tombol jeda mengambang bisa digeser -- js/khi.js, css/style.css, index.html). Sebelumnya v166 (book247: KHI -- stabilo kuning kalimat yang dibaca, ketuk kalimat untuk mulai baca, tombol jeda mengambang -- js/khi.js, css/style.css, index.html). Sebelumnya v165 (book246: ▶️ header juga membacakan KARTU DEPAN Kata-kata Hari Ini -- js/khi.js, js/app.js, index.html). Sebelumnya v164 (book245: Kata-kata Hari Ini dibacakan suara lewat tombol ▶️ header -- js/khi.js, js/app.js, index.html). Sebelumnya v163 (book244: Kata-kata Hari Ini -- JADWAL TAYANG tanggal + jam WIB (2026-12-01 10:00) -- js/khi.js, apps-script/KataHariIniCode.gs, index.html). Sebelumnya v162 (book243: Kata-kata Hari Ini -- geser melewati ujung membuka item PERTAMA/TERAKHIR tab tujuan, bukan item hari ini -- js/khi.js, js/presentation-studio.js [link daftar putar YouTube playlist?list=PL... di tab YouTube], index.html). Sebelumnya v161 (book242: Kata-kata Hari Ini -- A-/A+ & lebar ↔ (HP+komputer) di kartu depan & halaman baca, panah ←/→ & tombol ‹ › di kartu depan = slide sebelum/sesudahnya -- js/khi.js, css/style.css, index.html). Sebelumnya v160 (book241: tulisan tombol kirim Studio diseragamkan jadi "▶️ Tampilkan" -- js/presentation-studio.js, index.html). Sebelumnya v159 (book240: catatan kaki "Notes saja" untuk beberapa ayat bisa DIPISAH per ayat atau DIGABUNG jadi 1 slide -- js/presentation-studio.js, js/app.js, index.html). Sebelumnya v158 (book238: admin banyak + ubah + tandai-hapus Kata-kata Hari Ini, kolom Izin di Sheet Pengguna (khi/kidung/alkitab), penanda offline di kartu, default FirmanTuhan no 1 -- js/khi.js, js/csv.js, js/levels.js, js/app.js, js/revisi.js, js/bible-edit.js, apps-script/KataHariIniCode.gs, apps-script/Code.gs, css/style.css, index.html). Sebelumnya v157 (book237: pembaruan Kata-kata Hari Ini otomatis -- versi mengikuti "terakhir diubah" Sheet, cek tiap 1 menit/5 menit, tombol 🔄 di kartu -- js/khi.js, apps-script/KataHariIniCode.gs, index.html). Sebelumnya v156 (book236: Kata-kata Hari Ini -- salin, menu tampilkan-lagi/perbarui, kelola oleh admin -- js/khi.js, apps-script/KataHariIniCode.gs, index.html, css/style.css, js/offline-tags.js). Sebelumnya v155 (book235: URL Apps Script Kata-kata Hari Ini dipasang di js/config.js (KHI_APPS_SCRIPT_URL). Sebelumnya v154 (book234: seragam tulisan Studio -- semua tombol masuk-daftar = "➕ Daftar"/"➕ Daftar Semua", semua tombol lihat-dulu = "👁️ Pratinjau" (+ Pratinjau di Alkitab, Pengumuman, Pesan), File: "💾 Simpan" -- js/presentation-studio.js, index.html). Sebelumnya v153 (book233: catatan kaki saja dibagi 2-5 slide, ayat IND & IND+ENG tidak saling timpa + pesan hasil, bentuk item terjaga saat sinkron, opsi lanjutan Alkitab disembunyikan di Mode Mudah -- js/presentation-studio.js, js/collections.js, js/app.js, present.html, index.html, css/style.css). Sebelumnya v152 (book232: antrean "Ulang: Semua" utk link YouTube di tab YouTube + Mode Mudah memuat YouTube & Efek Panggung, tombol "Mode Lengkap" -- js/presentation-studio.js). Sebelumnya v151 (book231: Mode Mudah Studio (show/hide sederhana untuk pengguna baru) -- js/presentation-studio.js, css/style.css, index.html). Sebelumnya v150 (book230: Kata-kata Hari Ini -- js/khi.js, apps-script/KataHariIniCode.gs, js/config.js, js/settings.js, js/app.js, index.html, css/style.css). Sebelumnya v149 (book229: tanda ✅🟡🌐 ikon header tidak terpotong di HP -- css/style.css). Sebelumnya v148 (book228: tombol 📸 Simpan TAMPILAN LAYAR (slide + coretan) di present.html. Sebelumnya v147 (book227: Simpan/Impor Kumpulan Ayat ke file .bvp -- js/collection-bvp.js, js/app.js, js/presentation-studio.js, index.html). Sebelumnya v146 (book226: Alt+1 = buka/tutup Studio, Bel Cepat -> Ctrl+Shift+1..9 -- js/shortcuts.js, js/presentation-studio.js, index.html). Sebelumnya v145 (book225: cadangan 1 versi shell sebelumnya + pemasangan yang tidak lengkap DIBATALKAN (versi lama tetap jalan); cache audio bacaan offline "book-vp-audio-v1" permanen; antrean kirim catatan/progres -- sw.js, js/sync.js, js/audio-offline.js, js/media.js, js/offline-tags.js, js/shortcuts.js, js/presentation.js, index.html). Sebelumnya v144 (book224: DATA BESAR [efek suara MP3, latar, pdf.js] kini disimpan di cache TERPISAH \"book-vp-data-v1\" yang TIDAK dihapus saat versi naik + dipindahkan dari cache lama saat pemasangan, sehingga tidak perlu unduh ulang tiap ada pembaruan; lencana offline di nama menu Studio; pintasan Alt+1 buka Studio -- sw.js, js/presentation-studio.js, js/presentation.js, css/style.css, index.html). Sebelumnya v143 (book223: tab kategori favorit langsung terlihat (Layar 2 + Studio), cari kata Alkitab & cari isi syair kidung/Kidung Anak di Studio, daftar YouTube tersimpan tidak diunduh ulang < 10 menit -- present.html, index.html, js/presentation-studio.js, sw.js). Sebelumnya v142 (book222: pilih banyak item lalu pindah, warna favorit per kategori, lencana Offline + YouTube diblokir saat offline -- index.html, present.html, css/style.css, js/collections.js, js/presentation-studio.js, sw.js). Sebelumnya v141 (book221: PDF offline [pdf.js lokal], favorit maks 30 + kategori + pintasan Ctrl+Alt+angka, teks kidung belum termuat, Sinkronkan ulang di atas menu, tombol 📖 bisa digeser -- index.html, present.html, js/collections.js, js/presentation-studio.js, js/kidung-ui.js, js/quickjump.js, js/vendor/pdfjs/*, sw.js). Sebelumnya v140 (book220b: layar baca Kidung di komputer -- header atas hilang otomatis 3 detik, rata kiri/tengah, lirik panjang: gulir / semua 1 layar / dibagi per layar -- js/kidung-ui.js, css/style.css, index.html, sw.js). Sebelumnya v139 (book220: tombol ⭐ Favorit (N) pindah ke header atas Studio, bilah chip muncul di bawah hanya saat dibuka -- index.html, css/style.css, js/presentation-studio.js, sw.js). Sebelumnya v138 (book219: dok Favorit = carousel 60px, gaya inline dari JS, geser per halaman -- js/presentation-studio.js, index.html, sw.js). Sebelumnya v137 (book218: dok Favorit = carousel satu baris tinggi tetap 42px, tanpa gulir vertikal -- css/style.css, js/presentation-studio.js, index.html, sw.js). Sebelumnya v136 (book217: dok Favorit jadi accordion, tidak terpotong -- css/style.css, js/presentation-studio.js, index.html, sw.js). Sebelumnya v135 (book216: dok ⭐ Favorit di luar kolom yang digulir (Studio + Pustaka Media); ganti nama: Favorit-Kidung, Favorit-Media, Announcement -- index.html, css/style.css, js/presentation-studio.js, js/media-library.js, js/kidung-ui.js, present.html, sw.js). Sebelumnya v134 (book215: pindah/hapus favorit -- dialog ⭐ + ✕ di chip). Sebelumnya v133 (book214: favorit Layar 2 = tombol kecil + panel cari, Studio: kolom cari favorit). Sebelumnya v132 (book213: bilah favorit di atas Kumpulan Ayat + kiri bawah Layar 2 dengan nomor slide; lonceng admin: pengguna unik per hari + jam masuk/terakhir -- js/presentation-studio.js, js/collections.js, js/app.js, js/adminbell.js, css/style.css, present.html, apps-script/Code.gs). Sebelumnya v131 (book212: terakhir login + menu terakhir (rinci: ayat Alkitab, kidung di HP/komputer, Studio Presentasi) tercatat di tab "Login awal" -- js/activitylog.js, js/kidung-ui.js, js/presentation-studio.js, js/signup.js, apps-script/Code.gs, index.html, sw.js). Sebelumnya v130 (book211: ⭐ Favorit + 🔗 Tautan antar slide Kumpulan Ayat -- tombol di Layar 2 (present.html) & Mode Layar Penuh; apps-script dirapikan: RevisiCode digabung ke Code.gs). Sebelumnya v129 (book210: panel Usulan Revisi -- jumlah huruf lama vs baru, isi ayat + catatan, penanda kuning pada bagian yang beda, pratinjau langsung -- js/revisi.js, css/annotations.css). Sebelumnya v128 (book209: 📝 usulan perbaikan CATATAN KAKI (Note) Alkitab Indonesia & Inggris Recovery + persetujuan administrator -- js/revisi.js, js/bible-edit.js, js/app.js, apps-script/RevisiCode.gs kolom Bagian). Sebelumnya v127 (book208: ✏️ Edit kidung/ayat langsung di Kumpulan Ayat + kotak usulan ke pusat; apps-script/Code_GABUNGAN.gs + setupRevisiTabs). Sebelumnya v126 (book207: 📮 Usulan Revisi kidung/ayat ke pusat + persetujuan administrator + tautan nomor antar bahasa -- js/revisi.js BARU, js/bible-edit.js, js/presentation-studio.js, js/app.js, css/annotations.css, index.html, apps-script/RevisiCode.gs BARU, apps-script/Code.gs, sw.js). Sebelumnya v125 (book206: 6 kendaraan baru di Efek Layar -- minibus hijau, motor, bus biru, kapal laut putih, becak, sepeda -- js/fun-fx.js, js/presentation-studio.js, sw.js). Sebelumnya v124 (book205: SoundCloud link pendek bisa Play lagi -- alias/cache/Apps Script + Layar 2 memuat js/sclink.js -- present.html, js/sclink.js, js/config.js, js/app.js, apps-script/MediaLibraryCode.gs, sw.js). Sebelumnya v123 (book204: header kidung urut no - judul - birama - pengarang - jumlah bait di pratinjau Studio & saat disimpan ke Kumpulan Ayat -- js/presentation-studio.js, js/kidung-ui.js, sw.js). Sebelumnya v122 (book203: tulisan CUSTOM tersimpan + tombol pensil, info lintasan -- js/fun-fx.js, js/presentation-studio.js, sw.js). Sebelumnya v121 (book202: SoundCloud tahan &amp;/URN + detail teknis, kereta 5 gerbong, helikopter hadap depan, header kidung urut baru)
// v120 (book201: efek kendaraan kereta api/kereta kuda/mobil/helikopter/pesawat/balon udara + suara bisa di-mute)
// v119 (book200: SoundCloud link dibersihkan, 🎧 Musik Latar mudah, pintasan kolom YouTube)
// v118 (book199: 📖 pindah kitab/kidung cepat, layar penuh Cepat, toolbar kidung terlipat di HP)
// v117 (book198: nomor/pindah/duplikat kumpulan, pita pengumuman, PUJI TUHAN+CUSTOM, header kidung satu baris)
// v116 (book197: tanda // SHORTCUT di semua pintasan)
// v115 (book196: Cek versi Layar 2, potong format menit:detik, posisi Amin acak/kunci)
// v114 (book195: Hentikan SEMUA efek+suara+bel, potong durasi suara, info durasi, gaya tulisan timbul)
// v113 (book194: pusat pintasan js/shortcuts.js + dialog, tulisan timbul AMIN/HALELUYA/O TUHAN YESUS)
// v112 (book193: Amin F5-F8, Seru Nama Tuhan, Matahari)
// v111 (book192: efek penenang transparan & kecil, berulang; Hitung Hewan)
// v110 (book191: Golden Buzzer teks emas penuh, Es Krim Tenang, Akuarium Tenang, tombol Semua Bait kidung)
// v109 (book190: Auto Full, video lokal & file ke Kumpulan, template Acara Zoom)
// (lama) v108: // v108 (book189: pencarian SoundCloud di menu YouTube Studio -- js/presentation-studio.js, sw.js). Sebelumnya v107 (book188: tombol ↔ 3 tingkat, judul kidung tanpa huruf dobel, K365, label mdrnpy). Sebelumnya v106 (book187: animasi geser mengikuti arah maju/mundur -- present.html, js/presentation.js, js/presentation-studio.js, sw.js). Sebelumnya v105 (book186: animasi pindah slide juga untuk gambar/PDF/PPT -- present.html, sw.js). Sebelumnya v104 (book185: 🎞️ Animasi Pindah Slide Layar 2 -- present.html, js/presentation-studio.js, index.html, sw.js). Sebelumnya v103/v101 (book182: Verifikasi Bahasa -- bandingkan notes Indonesia vs Inggris Recovery (js/notescompare.js BARU); Pustaka Media HP lebih lega: header menyembunyi saat gulir, tab di bilah bawah, tombol layar penuh -- js/langcheck.js, js/media-library.js, css/style.css, index.html, sw.js). Sebelumnya v100 (book181e: Tampilkan memecah 1 rentang (mis. Pengkhotbah 2:1-30) per 1-5 ayat/slide + panah, opsi 5 ayat -- js/presentation-studio.js, index.html). Sebelumnya v99 (book181d: tombol suara saat berjalan juga "Hak 3:1" -- js/app.js, index.html). Sebelumnya v98 (book181c: "Lanjut Mat 1:1" singkatan LAI di tombol jeda suara, minta penyimpanan permanen Chrome -- js/books.js, js/app.js, index.html). Sebelumnya v97 (book181b: tombol ⚡ Langsung ke Layar 2 membagi SEMUA ayat per 1-5 ayat/slide + panah; 18 Okt 2026, book181: daftar Kumpulan Studio ikut baris yang tayang juga saat halaman yang menggulir + saat kembali dari Layar 2 -- js/presentation-studio.js, index.html). Sebelumnya v96 (18 Okt 2026, book180: layar mengikuti suara tidak lagi tertahan oleh ketukan tombol ▶️ -- js/app.js, index.html). Sebelumnya v95 (18 Okt 2026, book179: layar mengikuti suara lebih kuat, klik catatan ke AWAL entri, Pustaka Media filter BibleRef/Tanggal + tanggal ddmmyy + filter lipat di HP, daftar Kumpulan Studio ikut gulir, tombol ⚡ Langsung ke Layar 2 -- js/app.js, js/footnotes.js, js/media-library.js, js/media-date.js BARU, js/presentation-studio.js, css/style.css, index.html, apps-script/MediaLibraryCode.gs). Sebelumnya v94 (18 Okt 2026, book178b: 🖼️ Logo Pojok Kiri Atas "Warta Gereja" di Efek Panggung -- present.html, js/presentation.js, js/presentation-studio.js, index.html). Sebelumnya v93 (18 Okt 2026, book178: ikon ayat 📋📚▶️ kecil & sebaris di HP, tanda catatan kaki Recovery dipulihkan lewat Note, tombol 🎧 Latar & baca penuh + ⏹ -- css/style.css, js/footnotes.js, js/app.js, js/media-library.js, index.html). Sebelumnya v92 (17 Okt 2026, book177: 🔗 Bagikan Kumpulan pakai daftar nama user + cari + klik langsung kirim -- js/collections.js, js/app.js, js/presentation-studio.js, index.html). Sebelumnya v91 (17 Okt 2026, book176: perbaikan posisi tulisan atas/tengah/bawah Layar 2, tombol Salin Link YouTube, 📌 Pasang ke Item, 🧹 Hapus Banyak Kumpulan -- present.html, js/presentation-studio.js, index.html). Sebelumnya v90 (17 Okt 2026, book175: opsi "Tulisan menghindari lingkaran" (mode Kamera Bulat) + pilihan "Dari Playlist SoundCloud" di dialog Audio Latar + tombol Salin Link -- present.html, js/presentation-studio.js, js/bg-audio-source-playlist.js BARU, index.html). Sebelumnya v89 (17 Okt 2026, book174: tombol atas/tengah/bawah = posisi TULISAN di Layar 2 (present.html) + posisi jendela terpisah, kontrol baca melayang bisa digeser -- present.html, js/presentation.js, js/presentation-studio.js, js/app.js, css/style.css, index.html). Sebelumnya v88 (17 Okt 2026, book173: posisi Layar 2 atas/tengah/bawah, Pengumuman tidak langsung tayang + Edit, hapus ayat sekumpulan, SoundCloud kecil + tombol Latar -- present.html, js/presentation.js, js/presentation-studio.js, js/collections.js, css/style.css, index.html). Sebelumnya v87 (17 Okt 2026, book172b: tooltip thumbnail YouTube lengkap bereemoji + tombol ↔ melebarkan daftar (kolom tengah+kanan menyatu) -- js/presentation-studio.js, css/style.css, index.html, sw.js). Sebelumnya v86 (17 Okt 2026, book172: tombol ▶️ Baca dari sini di baris ikon ayat, layar mengikuti suara tanpa menarik pembaca (3 bahasa 1 ayat tampil utuh), jeda/lanjut dari ayat terakhir + kontrol baca melayang -- js/app.js, css/style.css, index.html, sw.js). Sebelumnya v85 (17 Okt 2026, book171: daftar YouTube Studio -- toolbar ringkas (tombol 🎛 Filter buka/tutup, kategori 1 baris), daftar memenuhi layar (tidak lagi 3 baris), mode ☰ daftar / ▦ kotak-kotak dengan slider ukuran -- js/presentation-studio.js, css/style.css, index.html, sw.js). Sebelumnya v84 (17 Okt 2026, book170: Alkitab FULL SCREEN di HP -- kotak kolom Bebas + Sync menempel dari tepi atas sampai bawah layar saat mode baca penuh, garis pemisah 1 garis tipis tanpa jarak, kepala kolom/kata Sync disembunyikan (muncul saat ketuk 3x), mode Sejajar ikut 1 garis tipis -- js/app.js, css/style.css, index.html, sw.js). Sebelumnya v83 (17 Okt 2026, book169: mode NEMPEL (Mandarin + Pinyin per karakter) di Studio Presentasi & Layar 2 -- js/pinyin-ruby.js, js/presentation-studio.js, js/collections.js, present.html, css/style.css, index.html, sw.js). Sebelumnya v82 (17 Okt 2026, book168b: pembacaan suara per potongan kalimat + penanda PER KATA/karakter (mode 1 kolom & Nempel), label bahasa Nempel hanya di ayat paling atas -- js/tts-sync.js BARU, js/app.js, css/style.css, index.html, sw.js). Sebelumnya v81 (17 Okt 2026, book168: arah baru "Nempel" di Tampilan kolom -- tiap karakter Mandarin dengan pinyin-nya tepat di bawahnya -- js/pinyin-ruby.js BARU, js/app.js, css/style.css, index.html, sw.js). Sebelumnya v80 (16 Okt 2026, book167: MODE BACA PENUH di HP -- tombol ⛶ menyembunyikan header & toolbar, ketuk 3x/2x di pinggir untuk memunculkan; pemutar lagu mini bisa disembunyikan (🙈 / 🎵) tanpa menghentikan lagu -- js/app.js, js/media-library.js, css/style.css, index.html, sw.js). Sebelumnya v79 (16 Okt 2026, book166: pemutar MINI di bawah layar (syair kidung tetap terlihat saat lagu SoundCloud/MP3 main) + layar tetap menyala di HP -- js/media-library.js, css/style.css, index.html, sw.js). Sebelumnya v78 (16 Okt 2026, book165: daftar video Studio -- filter "Semua BibleRef" per kitab + label BibleRef, urutan bawaan ID Z-A (ID terbesar/terbaru dulu), baris SoundCloud dari Sheet ikut tampil -- js/presentation-studio.js, css/style.css, index.html, sw.js). Sebelumnya v77 (16 Okt 2026, book164: tulisan "Ayat 30, 31" di kotak Media terkait pasal ini bisa ditekan -> ayatnya tampil langsung di bawah video, Alkitab tetap tampil -- js/media-library.js, css/style.css, index.html, sw.js). Sebelumnya v76 (16 Okt 2026, book163: menu sidebar "🎬 Media" -- semua media ber-BibleRef per kitab, diputar di menu dengan ayat di bawah video -- js/media-library.js, js/app.js, css/style.css, index.html, sw.js). Sebelumnya v75 (16 Okt 2026, book162: ayat yang dirujuk video tampil di bawah video pada jendela pemutar -- js/media-library.js, css/style.css, index.html, sw.js). Sebelumnya v74 (16 Okt 2026: link MP3/MP4/YouTube bacaan Alkitab otomatis diambil ulang dari server kalau cache lebih tua 10 menit -- MP3 pertama & Link MP3 2 yang diedit di Sheet langsung tampil tanpa hapus cache -- js/media.js, index.html, sw.js). Sebelumnya v73 (16 Okt 2026: kolom BibleRef (teks "Kejadian 1:1-3; Yohanes 1:1") menggantikan AyatRef, media terkait pasal dicocokkan LOKAL dari daftar tersimpan (offline), grup "Tema pasal ini", cek link ganda, menu Cek BibleRef -- js/media-bibleref.js BARU, js/media-library.js, js/app.js, js/config.js, index.html, sw.js, apps-script/MediaLibraryCode.gs). Sebelumnya v72 (16 Okt 2026: "Media terkait pasal ini" di layar baca Alkitab jadi akordion per jenis/kategori -- js/media-library.js, css/style.css, index.html, sw.js). Sebelumnya v71 (16 Okt 2026: kolom Awal_Lagu di Daftar/Cari Kidung, daftar kidung & daftar YouTube Studio tampil 50 dulu lalu bertahap + info progres, "Referensi Media Lain" kosong diperkecil, MP3 ke-2 untuk bacaan Alkitab -- js/csv.js, js/kidung.js, js/kidung-ui.js, js/media.js, js/presentation-studio.js, css/style.css, index.html, sw.js, apps-script/Code.gs). Sebelumnya v70 (15 Okt 2026: warna kode kata kerja (H8802) beda dari nomor Strong (H430); pencarian per KELOMPOK kitab (Taurat, Injil, Nabi Kecil, Jantung Alkitab, dst) + Pilih kitab sendiri + satu kitab; versi cache CSS/JS dinaikkan supaya tampilan Strong baru terpakai -- js/footnotes.js, js/app.js, css/style.css, present.html, index.html, sw.js). Sebelumnya v69 (15 Okt 2026: nomor Strong KJV ({H3117}, {(H8802)}) tampil berwarna di layar baca, bisa dicari (ketik H3117), ikut tayang di Studio Presentasi & Layar 2 -- js/footnotes.js, js/csv.js, js/app.js, js/presentation.js, js/presentation-studio.js, js/bible-edit.js, present.html, css/style.css, index.html, sw.js). Sebelumnya v68 (15 Okt 2026: kolom Alkitab Bebas + Sync, 2 & 3 kolom -- tinggi ayat bernomor sama DIRATAKAN antar kolom sehingga SETIAP ayat sejajar (bukan cuma di tepi atas) -- js/app.js, index.html, sw.js). Sebelumnya v67 (15 Okt 2026: ☑️ Centang semua di dialog 🔄 Sinkronkan ulang const CACHE_NAME = "book-vp-shell-v66"; // v66 ( dialog unduhan pertama kali login -- js/sync-checklist.js, js/app.js, index.html, sw.js). Sebelumnya v66 (15 Okt 2026: pemilih bahasa (header const CACHE_NAME = "book-vp-shell-v65"; // v65 ( Kolom 1/2/3) menampilkan SEMUA bahasa terdaftar termasuk Pinyin yang belum diunduh + tawaran sinkron; kode bahasa Sheet dicocokkan longgar -- js/csv.js, js/app.js, index.html, sw.js). Sebelumnya v65 (15 Okt 2026: tombol "Centang semua" + petunjuk bahasa baru (Pinyin) di Bahasa yang Diunduh & Disimpan, peringatan versi belum terunduh di Studio -- js/app.js, js/presentation-studio.js, index.html, sw.js). Sebelumnya v64 (15 Okt 2026: nomor ayat Layar 2 diubah dari subscript ke SUPERSCRIPT (di atas baris) -- present.html, sw.js). Sebelumnya v63 (15 Okt 2026: nomor ayat di teks ayat gabungan Layar 2 jadi subscript berwarna (gelap=kuning, terang=biru kontras) -- present.html, sw.js). Sebelumnya v62 (15 Okt 2026: nama di atas blok ayat digabung per rentang, mis. Matius 28:19-20, bukan per ayat -- js/app.js, js/presentation-studio.js, index.html, sw.js). Sebelumnya v61 (15 Okt 2026: nama gabungan di paling atas Layar 2 disembunyikan kalau tiap ayat sudah punya nama sendiri -- present.html, js/presentation-studio.js, index.html, sw.js). Sebelumnya v60 (15 Okt 2026: 2 versi baru chs_pinyin & chssmp_pinyin di daftar bahasa Alkitab + Studio Presentasi, perkiraan ukuran data 55 -> 70 MB -- js/config.js, js/app.js, js/presentation-studio.js, js/collections.js, js/media.js, js/langcheck.js, index.html, sw.js). Sebelumnya v59 (15 Okt 2026: opsi "Notes saja" di Layar 2 -- js/presentation-studio.js, present.html, index.html, sw.js). Sebelumnya v58 (15 Okt 2026: pilihan Ayat/Notes per kolom di menu ⋮ > Tampilan kolom tidak lagi terpotong di sisi kanan panel -- css/style.css, index.html, sw.js). Sebelumnya v57 (15 Okt 2026: NOTES ayat tampil di Layar 2, bahasa notes Indonesia/Inggris dipilih di Studio > Alkitab -- js/presentation-studio.js, js/presentation.js, present.html, index.html, sw.js). Sebelumnya v56 (15 Okt 2026: tombol ➕ Daftar menyimpan item ayat MULTI-BAHASA (it.langs) + nama ayat di atas tiap ayat untuk item gabungan -- js/collections.js, js/app.js, js/presentation-studio.js, index.html, sw.js). Sebelumnya v55 (15 Okt 2026: kolom Alkitab bisa berisi AYAT atau NOTES per kolom, mis. ayat Indonesia | notes Inggris -- js/app.js, index.html, css/style.css, sw.js). Sebelumnya v54 (15 Okt 2026: kolom Alkitab Sync sejajar per NOMOR AYAT, multi-bahasa dalam 1 slide + nama ayat tiap ayat, nama kitab Layar 2 lebih besar + 24 warna -- js/app.js, js/presentation-studio.js, present.html, index.html, css/style.css, sw.js). Sebelumnya v53 (5 Okt 2026: tombol nomor ayat Alkitab selalu menuju ayat yang dipilih di semua mode 1/2/3 kolom & atas-bawah -- js/app.js, index.html, sw.js). Sebelumnya v52 (4 Okt 2026: chip ▶️ YouTube di Daftar Kidung ikut menghitung video Pustaka Media ber-KidungRef K51/S1/A1/T1/Y1 -- js/kidung-ui.js, index.html, sw.js). Sebelumnya v51 (4 Okt 2026: volume & kecepatan YouTube bisa diketik, thumbnail Kumpulan Ayat sampai 500px, video ber-KidungRef (K51/S1/T1/A1/KA1) tampil di layar baca kidung tanpa deploy ulang Apps Script -- index.html, css/style.css, js/presentation-studio.js, js/kidung-ui.js, js/kidung-ref.js, sw.js). Sebelumnya v50 (4 Okt 2026: teks/CC YouTube tidak muncul lagi saat video diulang + slider kecepatan 0,25x-2x di kontrol utama -- present.html, js/presentation-studio.js, js/presentation.js, index.html, css/style.css). Sebelumnya v49 (3 Okt 2026, tahap 3: thumbnail YouTube tersimpan otomatis untuk offline (komputer saja, maks 500, gambar pengganti kalau belum tersimpan) -- js/yt-thumb-cache.js BARU, js/media-library.js, index.html, sw.js; cache gambar \"book-vp-ytthumbs-v1\" TIDAK dihapus saat versi naik). Sebelumnya v48 (3 Okt 2026: panel Pustaka Media + efek suara Studio memakai daftar tersimpan saat offline (komputer saja) -- js/media-library.js, js/presentation-studio.js, css/style.css, index.html). Sebelumnya v47 (2 Okt 2026: Layar 2 (present.html) & Studio bisa dibuka OFFLINE -- semua berkas dicache sekaligus saat pemasangan (precache), tidak lagi menunggu dibuka online dulu; halaman tidak menggantung kalau jaringan lemot; daftar YouTube tersimpan offline -- sw.js, js/media-library.js, js/presentation-studio.js, index.html). Sebelumnya v46 (2 Okt 2026: pemutar YouTube Pustaka Media tampil lagi (z-index di belakang panel) + tombol Layar Penuh & Buka di YouTube -- css/style.css, js/media-library.js, index.html). Sebelumnya v45 (1 Okt 2026: tombol Play/Pause/Stop Audio Latar diseragamkan + badge "Tekan panah lagi" hilang saat Manual -- js/bg-audio.js, js/bg-audio-dialog.js, js/presentation-studio.js, index.html). Sebelumnya v44 v44 (1 Okt 2026: tampilan Kidung Layar 2 -- jarak seragam bait/koor, label KOOR lebih besar, nomor bait berwarna, slider di tab Tampilan -- present.html, index.html, js/presentation-studio.js). Sebelumnya v43 (30 Sep 2026 e: dialog (Audio Latar, Edit Syair, Sinkronkan ulang) z-index 1300 tidak lagi di belakang Studio + legenda warna tombol Audio Latar -- css/style.css, index.html). Sebelumnya v42 v42 (30 Sep 2026 d: progress bar + geser posisi lagu latar, tombol Audio Latar berwarna per status -- present.html, index.html, css/style.css, js/bg-audio.js, js/presentation-studio.js). Sebelumnya v41 v41 (30 Sep 2026 c: menu 🔄 Sinkronkan ulang jadi 1 checklist + cek pembaruan + mode di belakang layar -- js/sync-checklist.js baru, js/app.js, js/kidung-anak.js, index.html). Sebelumnya v40 v40 (30 Sep 2026 b: pilihan kecepatan lagu YouTube 0,25x-2x -- index.html, present.html, js/bg-audio.js, js/presentation-studio.js). Sebelumnya v39 (30 Sep 2026: Ubah Tanggal Mulai rencana baca menghitung ulang centang; 📺 Teks langsung memutar YouTube + teks tampil; notifikasi tombol audio -- js/app.js, js/bg-audio.js, js/presentation-studio.js, index.html). Sebelumnya v38 (28 Sep 2026: KidungRef + kode T/Y/A, tombol 📺 Teks di daftar YouTube Studio, pencarian ketik kode kidung, daftar bertahap -- js/kidung-ref.js, js/presentation-studio.js, css/style.css, index.html). Sebelumnya v37 (28 Sep 2026: Pustaka Media tab YouTube -- 5 filter (Sumber/Channel/Kategori/Keterangan/KidungRef) + total + tombol kidung di kartu (lihat isi / buka menu Kidung) -- js/media-library.js, css/style.css, index.html). Sebelumnya v36 (28 Sep 2026: kolom KidungRef di Video YouTube Studio -- K130/S130/KA13 jadi tombol yang membuka kidung -- js/kidung-ref.js baru, js/presentation-studio.js, css/style.css, index.html). Sebelumnya v35 (28 Sep 2026: animasi ikan/burung Layar 2 tetap bergerak walau sistem memakai "kurangi gerakan" + orang hari 7 di Layar Masuk dirapatkan -- css/book-scene.css, js/book-scene.js, present.html, index.html). Sebelumnya v34 (27 Sep 2026: tombol ▶ Play/⏸ Pause Audio Latar YouTube digabung jadi 1 toggle -- dulu tidak pernah berubah tampilan sendiri, lihat FILE-YANG-DIUBAH-TOGGLE-PLAY-LATAR-YOUTUBE.md -- index.html, js/presentation-studio.js). Sebelumnya v33 (26 Sep 2026, lanjutan: (a) Pen Studio index.html/presentation-studio.js -- disamakan dgn Layar 2: tombol ujung Bulat/Kuas, swatch warna kustom 24-bit; (b) Layar 2 present.html -- Latar Belakang (Gelap/Putih/kustom 24-bit/Asli) di belakang coretan + tombol 💾 Simpan Gambar (PNG, nama file otomatis dari Kumpulan Ayat yang sedang tayang atau book-vp-tanggal-jam kalau tidak ada) -- js/ink-engine.js, present.html, js/presentation-studio.js, index.html, css/style.css). Sebelumnya v32 (24 Sep 2026: perbaikan CSS present.html -- posisi kamera mode Kiri/Kanan & Atas/Bawah tidak lagi ditimpa bubble-pos-*). Sebelumnya v29 (23 Sep 2026: 🌄 Latar Master -- js/bg-master.js + assets/backgrounds/, hook kecil di present.html & index.html). Sebelumnya v28: v28 (21 Sep 2026: Cache offline (IndexedDB) untuk Kidung Anak + tombol "Sinkronkan ulang Kidung Anak" di menu ⋮ -- js/db.js store baru "kidungAnak", DB_VERSION 8->9). Sebelumnya v27 (21 Sep 2026: Pen Studio -- Penghapus, preset ketebalan Tipis/Tebal/Super Tebal, Undo/Redo; + Coret-coret LANGSUNG di present.html -- js/ink-engine.js baru, protokol pesan "pen" berubah). Sebelumnya v26 (21 Sep 2026: Penanda berkategori + Edit Ayat Administrator -- js/annotations.js, js/bible-edit.js, css/annotations.css baru; hook kecil di js/app.js). Sebelumnya v25 (21 Sep 2026: AI Chat Riset Tema & Mode Khotbah -- js/aichat-riset.js + css/aichat-riset.css baru, hook kecil di js/aichat.js). Sebelumnya v24 (20 Sep 2026: Rencana Baca Multi-Jalur -- js/plans-multi.js + css/plans-multi.css baru, hook kecil di js/app.js). Sebelumnya v23 (20 Sep 2026: perbaikan "Studio & notifikasi tidak bisa dibuka" -- Studio tahan berkas modul hilang, app.js init terpisah, semua ?v= dinaikkan). Sebelumnya v22 (tahap 3: pustaka upload audio, js/bg-audio-library.js + js/bg-audio-source-upload.js, present.html blob). Sebelumnya v21 (tahap 2: js/bg-audio-source-kidung.js + kolom link_soundcloud). Sebelumnya v20 (20 Sep 2026): js/bg-audio-dialog.js baru + tahap-tahap "Sumber audio"

// Cache thumbnail YouTube (dikelola js/yt-thumb-cache.js) -- harus lolos dari penghapusan cache versi lama.
const KEEP_CACHE_THUMBS = "book-vp-ytthumbs-v1";

// ------------------------------------------------------------
// book224 -- CACHE DATA BESAR YANG TIDAK PERNAH DIHAPUS OTOMATIS.
// PENYEBAB LAMA "selalu disuruh unduh lagi": tiap deploy CACHE_NAME naik -> blok "activate" menghapus SEMUA cache versi lama,
// termasuk 14+ efek suara MP3 yang sudah diunduh operator (status "📥 Unduh N Efek Suara" muncul lagi), pdf.js, dst.
// SEKARANG: berkas besar yang jarang berubah (assets/sounds, assets/backgrounds, js/vendor, file audio) disimpan di cache TERPISAH
// KEEP_CACHE_DATA. Cache ini (a) tidak ikut dihapus saat versi naik, (b) diisi dari cache lama saat versi baru terpasang (migrasi, tanpa
// internet), (c) dibaca CACHE DULU tanpa pembaruan latar belakang -- jadi PAKAI DATA LAMA, tidak mengunduh ulang walau ada update.
// CARA MEMAKSA UNDUH ULANG berkas BERNAMA SAMA yang diganti operator: ganti nama berkasnya (disarankan), atau ubah "-v1" jadi "-v2" di
// bawah (semua data besar diunduh sekali lagi).
// ------------------------------------------------------------
const KEEP_CACHE_DATA = "book-vp-data-v1";
// book225 -- audio bacaan Alkitab yang disimpan operator untuk offline (js/audio-offline.js menulis ke cache ini dari halaman). TIDAK pernah dihapus otomatis.
const KEEP_CACHE_AUDIO = "book-vp-audio-v1";
const SHELL_PREFIX = "book-vp-shell-v";
function shellVersionOf_(k) { const m = /^book-vp-shell-v(\d+)$/.exec(k || ""); return m ? parseInt(m[1], 10) : -1; }
function isDataAssetUrl_(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.origin !== self.location.origin) return false;
    const p = u.pathname;
    return /\/assets\/(sounds|backgrounds)\//i.test(p) || /\/js\/vendor\//i.test(p) || /\.(mp3|m4a|ogg|wav)$/i.test(p);
  } catch (e) { return false; }
}
// Jawab permintaan "Range" (pemutar audio/video) dari salinan utuh di cache -> potongan 206 yang benar.
async function rangeFromCached_(req, cached) {
  const h = req.headers.get("range");
  if (!h) return cached;
  const m = /bytes=(\d*)-(\d*)/.exec(h);
  if (!m || (m[1] === "" && m[2] === "")) return cached;
  const buf = await cached.arrayBuffer();
  const size = buf.byteLength;
  const start = m[1] === "" ? Math.max(0, size - parseInt(m[2], 10)) : parseInt(m[1], 10);
  const end = m[1] === "" || m[2] === "" ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
  if (start > end || start >= size) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": cached.headers.get("Content-Type") || "application/octet-stream",
      "Content-Length": String(end - start + 1),
      "Content-Range": "bytes " + start + "-" + end + "/" + size,
    },
  });
}
function isCrossOriginMedia_(req) {
  try {
    const u = new URL(req.url);
    if (u.origin === self.location.origin) return false;
    return req.destination === "audio" || req.destination === "video" || /\.(mp3|m4a|ogg|wav|aac|flac|mp4|webm)$/i.test(u.pathname);
  } catch (e) { return false; }
}
async function dataAssetResponse_(req) {
  const dc = await caches.open(KEEP_CACHE_DATA);
  const cached = await dc.match(req.url, { ignoreSearch: true });
  if (cached) return rangeFromCached_(req, cached); // PAKAI DATA LAMA -- tidak ke jaringan sama sekali
  const res = await fetch(req);
  // Hanya jawaban utuh (200) yang disimpan; potongan 206 dari permintaan Range tidak disimpan.
  if (res && res.status === 200) dc.put(req.url, res.clone()).catch(() => {});
  return res;
}

const NEVER_CACHE_HOSTS = [
  "nominatim.openstreetmap.org",
  "script.google.com",
  "script.googleusercontent.com",
  "biblereader.online",
  "www.youtube.com",
  "youtube.com",
  "youtube-nocookie.com",
  "ytimg.com",
  "i.ytimg.com",
  "googlevideo.com",
  "docs.google.com",
  "drive.google.com",
  "spreadsheets.google.com",
  "w.soundcloud.com",
  "api.soundcloud.com",
  "soundcloud.com",
  "api-v2.soundcloud.com",
];

function isNeverCacheUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    return NEVER_CACHE_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith("." + h));
  } catch (e) {
    return false;
  }
}

// ------------------------------------------------------------
// BARU (2 Okt 2026) -- PRECACHE: begitu versi baru terpasang (online),
// index.html + present.html + SEMUA css/js/gambar yang mereka muat
// langsung disimpan. Daftar berkasnya DIBACA OTOMATIS dari kedua HTML itu
// (termasuk "?v=" terbarunya), jadi tidak perlu daftar manual yang bisa
// ketinggalan tiap kali versi dinaikkan.
// PENYEBAB LAMA "Layar 2 tidak bisa dibuka offline": cache lama baru terisi
// kalau halaman itu SUDAH PERNAH dibuka online setelah versi terbaru; padahal
// tiap deploy (CACHE_NAME naik) cache lama dihapus -> kosong lagi, dan
// present.html + js-nya sendiri (ink-engine, soundfx, book-scene, dst) belum
// sempat tersimpan.
// ------------------------------------------------------------
const PRECACHE_PAGES = ["index.html", "present.html"];
const PRECACHE_EXTRA = [
  "assets/logo-inchrist.png",
  "assets/logo-warta-gereja.png",
  "assets/backgrounds/alam_1-thumb.jpg",
  "assets/backgrounds/alam_3-thumb.jpg",
  // book263 -- TEMPLATE ACARA (assets/templates/): daftar & gambar tiap acara (Layar 2 offline). Acara baru: tambahkan file-filenya di sini (lihat CARA-TAMBAH-TEMPLATE.md)
  "assets/templates/index.json",
  "sppn/depan.html",
  "sppn/peta-immanuel.html",
  "sppn/peta-immanuel.jpg",
  "sppn/denah-hall.jpg",
  "sppn/denah-kamar.jpg",
  "sppn/twibbon/k-1.webp",
  "sppn/twibbon/k-10.webp",
  "sppn/twibbon/k-11.webp",
  "sppn/twibbon/k-13.webp",
  "sppn/twibbon/k-14.webp",
  "sppn/twibbon/k-15.webp",
  "sppn/twibbon/k-16.webp",
  "sppn/twibbon/k-17.webp",
  "sppn/twibbon/k-2.webp",
  "sppn/twibbon/k-3.webp",
  "sppn/twibbon/k-4.webp",
  "sppn/twibbon/k-5.webp",
  "sppn/twibbon/k-7.webp",
  "sppn/twibbon/k-8.webp",
  "sppn/twibbon/k-9.webp",
  "sppn/twibbon/t-1.webp",
  "sppn/twibbon/t-10.webp",
  "sppn/twibbon/t-11.webp",
  "sppn/twibbon/t-13.webp",
  "sppn/twibbon/t-14.webp",
  "sppn/twibbon/t-15.webp",
  "sppn/twibbon/t-16.webp",
  "sppn/twibbon/t-17.webp",
  "sppn/twibbon/t-2.webp",
  "sppn/twibbon/t-3.webp",
  "sppn/twibbon/t-4.webp",
  "sppn/twibbon/t-5.webp",
  "sppn/twibbon/t-7.webp",
  "sppn/twibbon/t-8.webp",
  "sppn/twibbon/t-9.webp",
  "sppn/twibbon/t-18.webp",
  "sppn/twibbon/k-18.webp",
  "sppn/twibbon/t-19.webp",
  "sppn/twibbon/k-19.webp",
  "sppn/twibbon/t-20.webp",
  "sppn/twibbon/k-20.webp",
  "sppn/twibbon/t-21.webp",
  "sppn/twibbon/k-21.webp",
  "sppn/fonts/poppins.woff2",
  "sppn/fonts/playfair-display.woff2",
  "sppn/fonts/bebas-neue.woff2",
  "sppn/fonts/pacifico.woff2",
  "sppn/fonts/dancing-script.woff2",
  "sppn/fonts/caveat.woff2",
  "sppn/handout.html",
  "sppn/game-ayat.html",
  "sppn/poster.html",
  "sppn/twibbon.html",
  "assets/templates/sppn-2026/poster-peserta-persegi.jpg",
  "assets/templates/sppn-2026/poster-peserta-lebar-1.jpg",
  "assets/templates/sppn-2026/poster-peserta-lebar-2.jpg",
  "assets/templates/sppn-2026/poster-peserta-tegak.jpg",
  "assets/templates/sppn-2026/template.json",
  "assets/templates/sppn-2026/kartu-nama-1.jpg",
  "assets/templates/sppn-2026/kartu-nama.jpg",
  "assets/templates/sppn-2026/pita-putih.png",
  "assets/templates/sppn-2026/pita.png",
  "assets/templates/sppn-2026/saksi-kristus.jpg",
  "assets/templates/sppn-2026/sidang-2026-seri1.jpg",
  "assets/templates/sppn-2026/sidang-2026-seri2.jpg",
  "assets/templates/sppn-2026/sidang-2026.jpg",
  // book221 -- pdf.js lokal supaya unggah/konversi PDF jalan OFFLINE (lihat loadPdfJs() di js/presentation-studio.js)
  "js/vendor/pdfjs/pdf.min.js",
  "js/vendor/pdfjs/pdf.worker.min.js",
];
const NAV_TIMEOUT_MS = 4000; // jaringan "ada tapi macet" -> pakai salinan tersimpan setelah ini
const PRECACHE_TIMEOUT_MS = 20000; // 1 berkas precache yang menggantung tidak boleh menahan pemasangan SW selamanya

function withTimeout_(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

function scopeUrl_(rel) {
  return new URL(rel, self.registration.scope).href;
}
// Kunci cache halaman = alamat TANPA "?query" supaya present.html?x=1 tetap ketemu.
function pageKey_(urlStr) {
  const u = new URL(urlStr);
  u.search = "";
  u.hash = "";
  return u.href;
}
function localAssetsFromHtml_(html, baseUrl) {
  const out = new Set();
  const re = /<(?:script|link|img)\b[^>]*?\b(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html))) {
    try {
      const u = new URL(m[1], baseUrl);
      if (u.origin !== self.location.origin) continue;
      if (!/\.(js|css|png|jpe?g|webp|svg|ico|json|webmanifest|woff2?)$/i.test(u.pathname)) continue;
      u.hash = "";
      out.add(u.href);
    } catch (e) { /* abaikan */ }
  }
  return Array.from(out);
}
async function precacheShell_() {
  // book225 -- hitung berkas penting yang GAGAL diunduh (sinyal jelek di tengah jalan) supaya pemasangan yang tidak lengkap bisa dibatalkan.
  const stats = { pagesFailed: 0, assetsFailed: 0, assetsTotal: 0 };
  const cache = await caches.open(CACHE_NAME);
  const assets = new Set(PRECACHE_EXTRA.map(scopeUrl_));
  for (const page of PRECACHE_PAGES) {
    try {
      const url = scopeUrl_(page);
      const res = await withTimeout_(fetch(new Request(url, { cache: "reload" })), PRECACHE_TIMEOUT_MS);
      if (!res || !res.ok) { stats.pagesFailed++; continue; }
      const html = await res.clone().text();
      await cache.put(pageKey_(url), res.clone());
      if (page === "index.html") await cache.put(pageKey_(self.registration.scope), res.clone()); // alamat akar "/"
      localAssetsFromHtml_(html, url).forEach((a) => assets.add(a));
    } catch (e) { stats.pagesFailed++; /* offline saat memasang -- lewati */ }
  }
  const dataCache = await caches.open(KEEP_CACHE_DATA);
  await Promise.allSettled(Array.from(assets).map(async (a) => {
    // book224 -- berkas data besar: kalau sudah ada di cache data (hasil unduhan/migrasi sebelumnya) JANGAN diunduh lagi.
    const isData = isDataAssetUrl_(a);
    if (isData && (await dataCache.match(a, { ignoreSearch: true }))) return;
    stats.assetsTotal++;
    try {
      const res = await withTimeout_(fetch(a), PRECACHE_TIMEOUT_MS);
      if (res && res.ok) await (isData ? dataCache : cache).put(a, res);
      else if (!isData && res && res.status >= 500) stats.assetsFailed++; // 404 tetap (berkas memang tidak ada) TIDAK menggagalkan pemasangan -- kalau tidak, pembaruan bisa macet selamanya
    } catch (e) { if (!isData) stats.assetsFailed++; throw e; }
  }));
  return stats;
}
// book225 -- ada versi shell sebelumnya yang masih tersimpan? (dipakai memutuskan: batalkan pemasangan yang tidak lengkap)
async function hasPreviousShell_() {
  const keys = await caches.keys();
  return keys.some((k) => shellVersionOf_(k) >= 0 && k !== CACHE_NAME);
}

self.addEventListener("install", (event) => {
  // Aktif secepatnya begitu terpasang -- tidak perlu menunggu semua tab
  // lama ditutup dulu. Precache gagal TIDAK boleh menggagalkan pemasangan.
  // book225 -- CADANGAN VERSI LAMA: kalau pemasangan versi baru TIDAK LENGKAP (halaman/berkas penting gagal diunduh karena sinyal jelek)
  //   dan masih ada versi lama yang utuh, pemasangan DIBATALKAN (reject) -> versi lama tetap aktif & tetap bisa dipakai offline;
  //   percobaan berikutnya terjadi otomatis saat aplikasi dibuka lagi. Cache baru yang setengah jadi dibuang.
  event.waitUntil((async () => {
    let stats = null;
    try { stats = await precacheShell_(); } catch (e) { stats = { pagesFailed: 2, assetsFailed: 999, assetsTotal: 0 }; }
    const incomplete = !stats || stats.pagesFailed > 0 || stats.assetsFailed > 0;
    if (incomplete && (await hasPreviousShell_())) {
      await caches.delete(CACHE_NAME).catch(() => {});
      throw new Error("pemasangan versi baru tidak lengkap -- versi lama dipertahankan");
    }
    await self.skipWaiting();
  })());
});

// book224 -- sebelum cache versi lama dihapus, salin dulu berkas "data besar"-nya (efek suara, latar, pdf.js) ke cache data permanen.
async function migrateDataFromOldCaches_(keys) {
  const dc = await caches.open(KEEP_CACHE_DATA);
  for (const k of keys) {
    if (k === CACHE_NAME || k === KEEP_CACHE_THUMBS || k === KEEP_CACHE_DATA || k === KEEP_CACHE_AUDIO) continue;
    try {
      const old = await caches.open(k);
      const reqs = await old.keys();
      for (const r of reqs) {
        if (!isDataAssetUrl_(r.url)) continue;
        if (await dc.match(r.url, { ignoreSearch: true })) continue;
        const res = await old.match(r);
        if (res && res.status === 200) await dc.put(r.url, res.clone());
      }
    } catch (e) { /* migrasi gagal untuk 1 cache -- lewati, tidak boleh menggagalkan aktivasi */ }
  }
}

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => migrateDataFromOldCaches_(keys).catch(() => {}).then(() => keys))
      .then((keys) => {
        // book225 -- simpan 1 versi shell SEBELUMNYA (yang terbaru di antara yang lama) sebagai cadangan; sisanya dihapus.
        const olderShells = keys.filter((k) => shellVersionOf_(k) >= 0 && k !== CACHE_NAME).sort((a, b) => shellVersionOf_(b) - shellVersionOf_(a));
        const backup = olderShells.length && shellVersionOf_(olderShells[0]) < shellVersionOf_(CACHE_NAME) ? olderShells[0] : "";
        return Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== KEEP_CACHE_THUMBS && k !== KEEP_CACHE_DATA && k !== KEEP_CACHE_AUDIO && k !== "book-vp-sppn-v1" && k !== backup).map((k) => caches.delete(k)));
      })
      .then(() => self.clients.claim())
  );
});

// book225 -- cari di cache BARU dulu, baru di cache cadangan/lain (caches.match biasa mencari menurut urutan pembuatan = versi LAMA menang).
async function matchPreferNew_(reqOrUrl, opts) {
  try {
    const c = await caches.open(CACHE_NAME);
    const hit = await c.match(reqOrUrl, opts);
    if (hit) return hit;
  } catch (e) { /* lanjut */ }
  return caches.match(reqOrUrl, opts);
}

// BARU (2 Okt 2026) -- jawaban untuk membuka halaman: NETWORK DULU (selalu
// terbaru saat online), tapi kalau jaringan gagal ATAU tidak menjawab dalam
// NAV_TIMEOUT_MS dan salinan tersimpan ada -> pakai salinan itu (dulu
// menunggu tanpa batas kalau WiFi tersambung tapi tanpa internet).
// Kalau halaman yang diminta present.html tapi belum tersimpan, JANGAN
// diganti index.html (dulu jendela Layar 2 malah menampilkan aplikasi
// utama) -- tampilkan petunjuk singkat.
const OFFLINE_PAGE_HTML_ = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Belum tersimpan offline</title></head><body style="font-family:sans-serif;background:#05070c;color:#f5f2e8;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center"><div><h2>Halaman ini belum tersimpan untuk offline</h2><p>Sambungkan internet sekali, buka aplikasi sampai terbuka penuh, tutup semua tab, lalu buka lagi. Setelah itu halaman ini bisa dibuka tanpa internet.</p></div></body></html>';

async function navigateResponse_(event, req) {
  const key = pageKey_(req.url);
  const lookup = () => matchPreferNew_(key); // book225: cache baru dulu, cadangan versi lama kalau tidak ada
  const net = fetch(req).then((res) => {
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE_NAME).then((c) => c.put(key, copy));
    }
    return res;
  });
  event.waitUntil(net.catch(() => {})); // biarkan pembaruan cache selesai walau jawaban sudah dikirim dari salinan
  const slow = new Promise((resolve) => {
    setTimeout(() => { lookup().then((c) => { if (c) resolve(c); }); }, NAV_TIMEOUT_MS);
  });
  try {
    return await Promise.race([net, slow]);
  } catch (e) {
    const cached = await lookup();
    if (cached) return cached;
    if (/present\.html$/i.test(new URL(req.url).pathname)) {
      return new Response(OFFLINE_PAGE_HTML_, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
    }
    const home = await matchPreferNew_(pageKey_(scopeUrl_("index.html")));
    return home || new Response(OFFLINE_PAGE_HTML_, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  // Cuma GET yang aman/masuk akal untuk dicache -- POST/PUT dst (mis.
  // ke Apps Script) dibiarkan lewat apa adanya, tidak pernah disentuh.
  if (req.method !== "GET") return;
  if (isNeverCacheUrl(req.url)) return; // biarkan browser tangani langsung (selalu perlu online, lihat catatan panjang di atas)

  // book313 -- folder sppn/: jaringan dulu, kalau offline pakai simpanan (tanpa membedakan ?v= / ?layar).
  if (new URL(req.url).pathname.includes("/sppn/")) {
    event.respondWith(fetch(req).catch(async () => (await caches.match(req.url, { ignoreSearch: true })) || new Response("SPPN belum tersimpan offline.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })));
    return;
  }

  // Dokumen HTML utama (index.html/present.html, dibuka lewat navigasi
  // browser atau window.open) -- NETWORK DULU (supaya selalu dapat
  // versi terbaru saat online), baru jatuh ke salinan cache kalau
  // offline/gagal. Ini beda dari aset statis di bawah (cache dulu)
  // karena halaman utama paling penting untuk SELALU terbaru saat ada
  // internet, tapi tetap WAJIB bisa dibuka sama sekali saat tidak ada.
  if (req.mode === "navigate") {
    event.respondWith(navigateResponse_(event, req));
    return;
  }

  // book225 -- audio/video dari situs LAIN (mis. MP3 bacaan Alkitab yang dihosting di luar): jangan disentuh SW (tidak disalin ke cache shell; potongan 206 memang tidak bisa disimpan).
  //   Penyimpanan offline-nya diurus js/audio-offline.js (cache "book-vp-audio-v1", hanya atas permintaan operator/pengguna).
  if (isCrossOriginMedia_(req)) return;

  // book224 -- data besar (efek suara, latar, pdf.js lokal): CACHE DATA permanen, cache dulu tanpa pembaruan latar belakang.
  if (isDataAssetUrl_(req.url)) {
    event.respondWith(dataAssetResponse_(req).catch(() => new Response("", { status: 504, statusText: "Offline & belum pernah dimuat sebelumnya" })));
    return;
  }

  // Aset statis (css/js/font Google/CDN pdf.js-mammoth, dst) -- CACHE
  // DULU (cepat + tetap kerja offline), lalu diam-diam diperbarui di
  // latar belakang kalau online (stale-while-revalidate) supaya tidak
  // "nyangkut" versi lama selamanya begitu operator online lagi --
  // URL yang mengandung "?v=..." (lihat index.html) otomatis jadi kunci
  // cache BARU tiap kali versinya dinaikkan, jadi pembaruan versi tetap
  // langsung kepakai begitu online, tanpa perlu menunggu apa pun di sini.
  event.respondWith(
    matchPreferNew_(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          // BARU (2 Okt 2026): respons "opaque" (CSS Google Fonts lewat <link>) ikut
          // disimpan supaya huruf Literata/Inter tidak hilang saat offline.
          if (res && (res.ok || res.type === "opaque")) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => null);
      if (cached) return cached; // networkFetch tetap jalan di latar belakang untuk perbarui cache, hasilnya tidak ditunggu di sini
      return networkFetch.then((res) => res || new Response("", { status: 504, statusText: "Offline & belum pernah dimuat sebelumnya" }));
    })
  );
});
