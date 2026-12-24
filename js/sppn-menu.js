// book313 -- Menu SPPN (khusus Administrator): 12 file folder sppn/ dalam 1 menu, ramah HP, dengan saklar aktif/nonaktif dari server.
window.SppnMenu = (function () {
  const KUNCI = "bvp_sppn_aktif"; // "tidak" = nonaktif (dibaca juga oleh halaman di folder sppn/)
  const HALAMAN = [["📍", "Peta Immanuel", "peta-immanuel.html"], ["🗺️", "Peta peserta", "peta-sppn.html"], ["🪑", "Kursi", "kursi.html"], ["🍽️", "Menu makan", "menu-sppn.html"], ["🚌", "Bus", "bus.html"],
    ["🎲", "Games", "game-sppn.html"], ["🎯", "Games dadu", "game-sppn-dadu.html"], ["🏛️", "Denah hall", "denah-hall.jpg"], ["📖", "Handout", "handout.html"], ["🧠", "Games Ayat Hafalan", "game-ayat.html"], ["🖼️", "Poster & Aset", "poster.html"], ["🤳", "Twibbon", "twibbon.html"]];
  const DATA = ["twibbon/t-18.webp", "twibbon/k-18.webp", "twibbon/t-19.webp", "twibbon/k-19.webp", "twibbon/t-20.webp", "twibbon/k-20.webp", "twibbon/t-21.webp", "twibbon/k-21.webp", "fonts/poppins.woff2", "fonts/playfair-display.woff2", "fonts/bebas-neue.woff2", "fonts/pacifico.woff2", "fonts/dancing-script.woff2", "fonts/caveat.woff2", "peta-immanuel.jpg", "denah-hall.jpg", "denah-kamar.jpg", "depan.html", "data-peserta.enc", "data-indonesia.js", "data-penduduk.js", "peta-bdi.js", "peta-kota.js",
    "twibbon/t-1.webp", "twibbon/k-1.webp", "twibbon/t-2.webp", "twibbon/k-2.webp", "twibbon/t-3.webp", "twibbon/k-3.webp", "twibbon/t-4.webp", "twibbon/k-4.webp", "twibbon/t-5.webp", "twibbon/k-5.webp", "twibbon/t-7.webp", "twibbon/k-7.webp", "twibbon/t-8.webp", "twibbon/k-8.webp", "twibbon/t-9.webp", "twibbon/k-9.webp", "twibbon/t-10.webp", "twibbon/k-10.webp", "twibbon/t-11.webp", "twibbon/k-11.webp", "twibbon/t-13.webp", "twibbon/k-13.webp", "twibbon/t-14.webp", "twibbon/k-14.webp", "twibbon/t-15.webp", "twibbon/k-15.webp", "twibbon/t-16.webp", "twibbon/k-16.webp", "twibbon/t-17.webp", "twibbon/k-17.webp"];
  const CACHE = "book-vp-sppn-v1"; // simpanan offline khusus SPPN (tidak ikut terhapus saat versi naik)
  const BERKAS = HALAMAN.map((h) => "sppn/" + h[2]).concat(DATA.map((d) => "sppn/" + d), [
    "assets/templates/sppn-2026/kartu-nama-1.jpg", "assets/templates/sppn-2026/kartu-nama.jpg", "assets/templates/sppn-2026/pita-putih.png", "assets/templates/sppn-2026/pita.png", "assets/templates/sppn-2026/poster-peserta-lebar-1.jpg", "assets/templates/sppn-2026/poster-peserta-lebar-2.jpg", "assets/templates/sppn-2026/poster-peserta-persegi.jpg", "assets/templates/sppn-2026/poster-peserta-tegak.jpg", "assets/templates/sppn-2026/saksi-kristus.jpg", "assets/templates/sppn-2026/sidang-2026-seri1.jpg", "assets/templates/sppn-2026/sidang-2026-seri2.jpg", "assets/templates/sppn-2026/sidang-2026.jpg",
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js", "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css",
    "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"]);
  let dariStudio = false, lapis, admin = false, diDaftar = false, sedang = false, ada = new Set(), tersimpan = 0, info = {}, jam = 0;

  async function hitung() {
    if (!window.caches) return;
    const c = await caches.open(CACHE); let n = 0;
    for (const u of BERKAS) { if (await c.match(u)) n++; if (await caches.match(u, { ignoreSearch: true })) ada.add(u); }
    tersimpan = n;
  }
  async function unduh() {
    if (sedang || !window.caches || !navigator.onLine || !aktif()) return;
    sedang = true;
    try {
      const c = await caches.open(CACHE);
      for (const u of BERKAS) { try { const r = await fetch(u, { cache: "no-cache" }); if (r.ok && aktif()) await c.put(u, r); } catch (e) {} await hitung(); if (lapis && diDaftar) daftar(); }
      await hitung();
    } finally { sedang = false; }
    if (!aktif()) await hapus(); else if (lapis && diDaftar) daftar();
  }
  // Nonaktif: buang semua salinan SPPN dari perangkat ini.
  async function hapus() {
    tersimpan = 0; ada.clear();
    hapusAlergi();
    try { localStorage.removeItem("peta_hp"); } catch (e) {}
    if (window.SppnPeserta) SppnPeserta.hapus();
    if (window.SppnDaftar) SppnDaftar.hapus(); // book350
    if (!window.caches) return;
    await caches.delete(CACHE);
    for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) if (new URL(r.url).pathname.includes("/sppn/")) await c.delete(r); }
  }
  const aktif = () => { try { return localStorage.getItem(KUNCI) !== "tidak"; } catch (e) { return true; } };
  const simpan = (a) => { try { localStorage.setItem(KUNCI, a ? "ya" : "tidak"); } catch (e) {} };
  const kirim = async (isi) => (await fetch(CONFIG.APPS_SCRIPT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ username: currentUser }, isi)) })).json();
  const buat = (tag, teks, gaya) => { const e = document.createElement(tag); if (teks) e.textContent = teks; if (gaya) e.style.cssText = gaya; return e; };
  const tombol = (teks, gaya, aksi) => { const b = buat("button", teks, "font:700 18px system-ui,sans-serif;border:2px solid #e8692c;border-radius:12px;padding:14px 10px;background:#fff;color:#1c2352;cursor:pointer;" + (gaya || "")); b.type = "button"; b.onclick = aksi; return b; };

  // Sembunyikan / tampilkan bagian SPPN di Studio sesuai saklar & level.
  function terapkan() {
    const boleh = admin && aktif();
    if (!aktif()) hapus().catch(() => {});
    const tw = document.getElementById("loginTwibbonBtn"); if (tw) tw.hidden = !aktif();
    document.querySelectorAll('iframe[src^="sppn/peta-sppn.html"]').forEach((f) => {
      const kotak = f.closest("details"); if (kotak) kotak.hidden = !aktif();
      if (!aktif() && f.src !== "about:blank") { f.dataset.asal = f.getAttribute("src"); f.setAttribute("src", "about:blank"); }
    });
    if (aktif()) document.querySelectorAll("iframe[data-asal]").forEach((f) => { f.setAttribute("src", f.dataset.asal); delete f.dataset.asal; });
    const b = document.getElementById("sppnMenuBtn"); if (b) b.hidden = !(admin || aktif()); // book322: semua user
    const s = document.getElementById("psSppnBtn"); if (s) s.hidden = !admin;
    if (lapis && !admin && !aktif()) tutup();
    return boleh;
  }

  async function segarkan() {
    if (typeof currentUser === "undefined" || !currentUser) return;
    try {
      const r = await kirim({ type: "sppn_status" });
      if (!r.ok || typeof r.aktif !== "boolean") return;
      const beda = aktif() !== r.aktif || info.waktu !== r.waktu;
      const gantiStatus = aktif() !== r.aktif;
      info = r; simpan(r.aktif); terapkan();
      
      if (lapis && beda && (diDaftar || gantiStatus)) daftar();
    } catch (e) {} // offline: pakai status terakhir
  }

  async function ubah() {
    const jadi = !aktif();
    if (!confirm(jadi ? "Aktifkan lagi SPPN?" : "Nonaktifkan SPPN? Semua file SPPN tidak bisa dibuka dari aplikasi.")) return;
    const password = prompt("Password login Anda (" + currentUser + "):"); if (!password) return;
    try {
      const r = await kirim({ type: "sppn_set", password, aktif: jadi });
      if (!r.ok || r.aktif !== jadi) return alert(r.error || "Belum berubah. Pastikan Code.gs terbaru sudah di-Deploy (New version).");
      simpan(jadi); terapkan(); daftar();
    } catch (e) { alert("Gagal menghubungi server. Coba saat online."); }
  }

  function bingkai(judul, file) {
    diDaftar = false;
    lapis.replaceChildren();
    const atas = buat("div", "", "display:flex;gap:10px;align-items:center;padding:6px 8px;background:#e8692c;color:#fff");
    atas.append(tombol("‹ Menu SPPN", "padding:8px 12px;font-size:16px", daftar), buat("b", judul, "font:700 18px system-ui,sans-serif"));
    const isi = buat("iframe", "", "flex:1;width:100%;border:0;background:#fdf6dc"); isi.src = "sppn/" + file + (file === "poster.html" && dariStudio ? "?studio" : ""); isi.title = judul; isi.allow = "fullscreen"; isi.allowFullscreen = true;
    lapis.append(atas, isi);
  }

  // book314 -- Alergi peserta (khusus Administrator). Nama TIDAK ditulis di file aplikasi: dibaca dari Excel / server.
  const KUNCI_ALERGI = "bvp_sppn_alergi";
  const bacaAlergi = () => { try { const d = JSON.parse(localStorage.getItem(KUNCI_ALERGI)); return d && d.pemilik === currentUser ? d : null; } catch (e) { return null; } };
  const hapusAlergi = () => { try { localStorage.removeItem(KUNCI_ALERGI); } catch (e) {} };
  const taruhAlergi = (data) => { try { localStorage.setItem(KUNCI_ALERGI, JSON.stringify({ pemilik: currentUser, data })); } catch (e) { alert("Gagal menyimpan di perangkat ini."); } };

  // Sheet dengan judul "No" + baris sub-judul (Pedas, Babi, udang, dst.), nama peserta di bawahnya.
  function uraiAlergi(wb) {
    for (const nama of wb.SheetNames) {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[nama], { header: 1, defval: "" });
      const i = rows.findIndex((r) => r.some((v) => String(v).trim().toLowerCase() === "no"));
      if (i < 0 || !rows[i + 1]) continue;
      const atas = rows[i], sub = rows[i + 1], kolomNo = atas.findIndex((v) => String(v).trim().toLowerCase() === "no"), hasil = [];
      let grup = "";
      for (let k = kolomNo + 1; k < Math.max(atas.length, sub.length); k++) {
        const g = String(atas[k] || "").trim(), s = String(sub[k] || "").trim();
        if (g) grup = g;
        const label = s ? (grup.toLowerCase() === "rasa" ? "Rasa " + s : s) : g;
        const orang = rows.slice(i + 2).map((r) => String(r[k] || "").trim()).filter(Boolean);
        if (label && orang.length) hasil.push([label, orang]);
      }
      if (hasil.length) return hasil;
    }
    return null;
  }

  async function unggahAlergi(file) {
    try {
      if (!window.XLSX) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
      const data = uraiAlergi(XLSX.read(await file.arrayBuffer()));
      if (!data) return alert("Tabel alergi tidak ditemukan (perlu kolom \"No\" dan nama di bawah jenis alergi).");
      taruhAlergi(data); layarAlergi();
      if (!confirm("Tersimpan di perangkat ini. Kirim juga ke server supaya Administrator lain bisa memuatnya?")) return;
      const password = prompt("Password login Anda (" + currentUser + "):"); if (!password) return;
      const r = await kirim({ type: "sppn_alergi_simpan", password, data });
      alert(r.ok ? "Sudah tersimpan di server." : r.error || "Gagal. Pastikan Code.gs terbaru sudah di-Deploy.");
    } catch (e) { alert("Gagal. Periksa file dan koneksi internet."); }
  }

  async function muatAlergi() {
    const password = prompt("Password login Anda (" + currentUser + "):"); if (!password) return;
    try {
      const r = await kirim({ type: "sppn_alergi", password });
      if (!r.ok || !Array.isArray(r.data)) return alert(r.error || "Belum ada data. Pastikan Code.gs terbaru sudah di-Deploy.");
      taruhAlergi(r.data); layarAlergi();
    } catch (e) { alert("Gagal menghubungi server. Coba saat online."); }
  }

  function layarAlergi() {
    if (!admin || !aktif() || !lapis) return;
    diDaftar = false;
    lapis.replaceChildren();
    const gulir = buat("div", "", "overflow:auto;height:100%");
    const badan = buat("div", "", "padding:16px;max-width:560px;margin:0 auto;font:16px system-ui,sans-serif");
    badan.append(tombol("‹ Menu SPPN", "padding:8px 12px;font-size:16px", daftar), buat("h2", "⚠️ Alergi & pantangan peserta"),
      buat("p", "Khusus Administrator. Jangan ditampilkan di Layar 2, difoto, atau dibagikan.", "font-weight:700;color:#b91c1c"));
    const pilih = buat("input"); pilih.type = "file"; pilih.accept = ".xlsx"; pilih.hidden = true;
    pilih.onchange = () => { if (pilih.files[0]) unggahAlergi(pilih.files[0]); };
    badan.append(pilih, tombol("📊 Upload Excel alergi", "width:100%;margin-bottom:8px", () => pilih.click()), tombol("🔓 Muat dari server", "width:100%", muatAlergi));
    const simpanan = bacaAlergi();
    if (simpanan) {
      const orang = new Map();
      simpanan.data.forEach(([j, ns]) => ns.forEach((n) => { if (!orang.has(n)) orang.set(n, []); orang.get(n).push(j); }));
      badan.append(buat("h3", "Per peserta (" + orang.size + " orang)"));
      [...orang].sort((a, b) => a[0].localeCompare(b[0])).forEach(([n, js]) => { const p = buat("p"); p.append(buat("b", n), ": " + js.join(", ")); badan.append(p); });
      badan.append(buat("h3", "Per jenis (untuk dapur)"));
      simpanan.data.forEach(([j, ns]) => { const p = buat("p"); p.append(buat("b", j + " (" + ns.length + ")"), ": " + ns.join(", ")); badan.append(p); });
      badan.append(tombol("🗑️ Hapus dari perangkat ini", "width:100%", () => { hapusAlergi(); layarAlergi(); }));
    } else badan.append(buat("p", "Belum ada data di perangkat ini."));
    gulir.append(badan); lapis.append(gulir);
  }

  // Saklar besar: MERAH = tekan untuk menonaktifkan, HIJAU = tekan untuk mengaktifkan.
  function saklar() {
    const on = aktif(), kotak = buat("div", "", "margin:14px 0");
    const b = tombol("", "width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:66px;padding:10px 18px;border:0;border-radius:40px;color:#fff;background:" + (on ? "#c62828" : "#2e7d32"), ubah);
    b.setAttribute("role", "switch"); b.setAttribute("aria-checked", String(on));
    const rel = buat("span", "", "flex:none;width:64px;height:34px;border-radius:20px;background:rgba(255,255,255,.35);display:flex;align-items:center;padding:3px;box-sizing:border-box;justify-content:" + (on ? "flex-end" : "flex-start"));
    rel.append(buat("span", "", "width:28px;height:28px;border-radius:50%;background:#fff"));
    b.append(buat("span", on ? "Nonaktifkan SPPN" : "Aktifkan SPPN", "font-size:19px"), rel);
    if (!navigator.onLine) { b.disabled = true; b.style.opacity = ".5"; }
    let ket = "Sekarang: SPPN " + (on ? "AKTIF" : "NONAKTIF");
    if (info.oleh) ket += " · diubah " + info.oleh + ", " + new Date(info.waktu).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" });
    if (!navigator.onLine) ket += " · saklar butuh internet";
    kotak.append(b, buat("div", ket, "text-align:center;margin-top:6px;font-size:14px"));
    return kotak;
  }

  function daftar() {
    diDaftar = true;
    lapis.replaceChildren();
    const gulir = buat("div", "", "overflow:auto;height:100%");
    const badan = buat("div", "", "padding:16px;max-width:560px;margin:0 auto;box-sizing:border-box;font:16px system-ui,sans-serif");
    const atas = buat("div", "", "display:flex;justify-content:space-between;align-items:center;gap:10px");
    atas.append(buat("h2", "🎪 Menu SPPN", "margin:0"), tombol("✕ Tutup", "padding:8px 12px;font-size:16px", tutup));
    badan.append(atas); if (admin) badan.append(saklar());
    if (aktif()) {
      const siap = tersimpan === BERKAS.length;
      badan.append(buat("p", "⚠️ Data sensitif (nama, alergi, nomor HP). Jangan difoto atau dibagikan.", "font-weight:700;color:#b91c1c"));
      const kisi = buat("div", "", "display:grid;grid-template-columns:1fr 1fr;gap:12px");
      HALAMAN.forEach(([ikon, nama, file]) => {
        const t = tombol(ikon + " " + nama, "min-height:76px", () => bingkai(nama, file));
        t.append(buat("small", !siap && !ada.has("sppn/" + file) ? "🌐 Butuh internet" : file === "peta-sppn.html" ? "🟡 Sebagian offline" : "✅ Bisa offline", "display:block;font-size:13px;font-weight:500;margin-top:4px"));
        kisi.append(t);
      });
      // book315: hanya dari menu utama SPPN, tidak tampil bila dibuka dari Studio Presentasi.
      if (admin && !dariStudio && window.SppnDaftar) kisi.append(tombol("📊 Daftar & grafik peserta", "min-height:76px", () => SppnDaftar.dengan(() => SppnDaftar.buka()))); // book347
      if (admin && !dariStudio && window.SppnPeserta) [["📋 Daftar pendaftaran", "daftar"], ["👥 Peserta bis Surabaya", "bus"]].forEach(([nama, jenis]) => kisi.append(tombol(nama, "min-height:76px", () => SppnDaftar.dengan(() => { diDaftar = false; SppnPeserta.layar(lapis, jenis, daftar); }))));
      if (admin) kisi.append(tombol("⚠️ Alergi peserta", "min-height:76px", () => SppnDaftar.dengan(layarAlergi))); // book352
      if (admin && !dariStudio && window.SppnDaftar) kisi.append(tombol("⬆️ Upload rekap ke server", "min-height:76px", () => SppnDaftar.unggah()), tombol("⬇️ Ambil data dari server", "min-height:76px", () => SppnDaftar.ambil())); // book353
      badan.append(kisi, buat("p", siap ? "✅ Tersimpan di HP ini. Peta peserta 🟡: latar peta satelit/jalan tetap butuh internet." : (sedang ? "⏳ Menyimpan untuk offline…" : "Belum tersimpan offline (" + tersimpan + "/" + BERKAS.length + ").")));
      if (!siap && !sedang) badan.append(tombol("⬇️ Download untuk offline (± 8.7 MB)", "width:100%", () => { unduh(); daftar(); }));
    } else badan.append(buat("p", "SPPN sedang nonaktif. Semua file SPPN tidak bisa dibuka dari aplikasi.", "font-weight:700;text-align:center"));
    gulir.append(badan); lapis.append(gulir);
  }

  function buka() {
    if (!admin && !aktif()) return;
    if (!lapis) {
      lapis = buat("div", "", "position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#fdf6dc;color:#1c2352"); document.body.append(lapis); daftar();
      jam = setInterval(() => { if (!document.hidden && navigator.onLine) segarkan(); }, 15000); // ikuti perubahan dari administrator lain
    }
    hitung().then(() => { if (lapis && diDaftar) daftar(); }).catch(() => {});
    segarkan();
  }
  function tutup() { clearInterval(jam); if (lapis) lapis.remove(); lapis = null; }

  function atur(isAdmin) { admin = !!isAdmin; terapkan(); segarkan(); }
  document.addEventListener("click", (e) => { const t = e.target.closest("#sppnMenuBtn, #psSppnBtn"); if (t) { dariStudio = t.id === "psSppnBtn"; tutup(); buka(); } });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) segarkan(); });
  ["online", "offline"].forEach((n) => window.addEventListener(n, () => { if (lapis && diDaftar) daftar(); }));
  return { atur, buka, tutup, taruhAlergi };
})();
