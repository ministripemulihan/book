// book313 -- Menu SPPN (khusus Administrator): 12 file folder sppn/ dalam 1 menu, ramah HP, dengan saklar aktif/nonaktif dari server.
window.SppnMenu = (function () {
  const KUNCI = "bvp_sppn_aktif"; // "tidak" = nonaktif (dibaca juga oleh halaman di folder sppn/)
  const HALAMAN = [["🗺️", "Peta peserta", "peta-sppn.html"], ["🪑", "Kursi", "kursi.html"], ["🍽️", "Menu makan", "menu-sppn.html"], ["🚌", "Bus", "bus.html"],
    ["🎲", "Games", "game-sppn.html"], ["🎯", "Games dadu", "game-sppn-dadu.html"], ["🏛️", "Denah hall", "denah-hall.jpg"], ["📍", "Peta Immanuel", "peta-immanuel.jpg"]];
  const DATA = ["data-indonesia.js", "data-penduduk.js", "peta-bdi.js", "peta-kota.js"];
  const CACHE = "book-vp-sppn-v1"; // simpanan offline khusus SPPN (tidak ikut terhapus saat versi naik)
  const BERKAS = HALAMAN.map((h) => "sppn/" + h[2]).concat(DATA.map((d) => "sppn/" + d), [
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js", "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css",
    "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"]);
  let lapis, admin = false, diDaftar = false, sedang = false, tersimpan = 0, info = {}, jam = 0;

  async function hitung() {
    if (!window.caches) return;
    const c = await caches.open(CACHE); let n = 0;
    for (const u of BERKAS) if (await c.match(u)) n++;
    tersimpan = n;
  }
  async function unduh() {
    if (sedang || !window.caches || !navigator.onLine || !admin || !aktif()) return;
    sedang = true;
    try {
      const c = await caches.open(CACHE);
      for (const u of BERKAS) { try { const r = await fetch(u, { cache: "no-cache" }); if (r.ok && aktif()) await c.put(u, r); } catch (e) {} }
      await hitung();
    } finally { sedang = false; }
    if (!aktif()) await hapus(); else if (lapis && diDaftar) daftar();
  }
  // Nonaktif: buang semua salinan SPPN dari perangkat ini.
  async function hapus() {
    tersimpan = 0;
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
    document.querySelectorAll('iframe[src^="sppn/peta-sppn.html"]').forEach((f) => {
      const kotak = f.closest("details"); if (kotak) kotak.hidden = !aktif();
      if (!aktif() && f.src !== "about:blank") { f.dataset.asal = f.getAttribute("src"); f.setAttribute("src", "about:blank"); }
    });
    if (aktif()) document.querySelectorAll("iframe[data-asal]").forEach((f) => { f.setAttribute("src", f.dataset.asal); delete f.dataset.asal; });
    const b = document.getElementById("sppnMenuBtn"); if (b) b.hidden = !admin;
    const s = document.getElementById("psSppnBtn"); if (s) s.hidden = !admin;
    if (lapis && !admin) tutup();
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
      if (gantiStatus && r.aktif) unduh();
      if (lapis && beda && (diDaftar || gantiStatus)) daftar();
    } catch (e) {} // offline: pakai status terakhir
  }

  async function ubah() {
    const jadi = !aktif();
    if (!confirm(jadi ? "Aktifkan lagi SPPN?" : "Nonaktifkan SPPN? Ke-12 file tidak bisa dibuka dari aplikasi.")) return;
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
    const isi = buat("iframe", "", "flex:1;width:100%;border:0;background:#fdf6dc"); isi.src = "sppn/" + file; isi.title = judul;
    lapis.append(atas, isi);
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
    badan.append(atas, saklar());
    if (aktif()) {
      const siap = tersimpan === BERKAS.length;
      badan.append(buat("p", "⚠️ Data sensitif (nama, alergi, nomor HP). Jangan difoto atau dibagikan.", "font-weight:700;color:#b91c1c"));
      const kisi = buat("div", "", "display:grid;grid-template-columns:1fr 1fr;gap:12px");
      HALAMAN.forEach(([ikon, nama, file]) => {
        const t = tombol(ikon + " " + nama, "min-height:76px", () => bingkai(nama, file));
        t.append(buat("small", !siap ? "🌐 Butuh internet" : file === "peta-sppn.html" ? "🟡 Sebagian offline" : "✅ Bisa offline", "display:block;font-size:13px;font-weight:500;margin-top:4px"));
        kisi.append(t);
      });
      badan.append(kisi, buat("p", siap ? "✅ Tersimpan di HP ini. Peta peserta 🟡: latar peta satelit/jalan tetap butuh internet." : (sedang ? "⏳ Menyimpan untuk offline…" : "Belum tersimpan offline (" + tersimpan + "/" + BERKAS.length + ").")));
      if (!siap && !sedang) badan.append(tombol("⬇️ Simpan untuk offline", "width:100%", () => { unduh(); daftar(); }));
    } else badan.append(buat("p", "SPPN sedang nonaktif. Ke-12 file tidak bisa dibuka dari aplikasi.", "font-weight:700;text-align:center"));
    gulir.append(badan); lapis.append(gulir);
  }

  function buka() {
    if (!admin) return;
    if (!lapis) {
      lapis = buat("div", "", "position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#fdf6dc;color:#1c2352"); document.body.append(lapis); daftar();
      jam = setInterval(() => { if (!document.hidden && navigator.onLine) segarkan(); }, 15000); // ikuti perubahan dari administrator lain
    }
    hitung().then(() => { if (lapis && diDaftar) daftar(); unduh(); }).catch(() => {});
    segarkan();
  }
  function tutup() { clearInterval(jam); if (lapis) lapis.remove(); lapis = null; }

  function atur(isAdmin) { admin = !!isAdmin; terapkan(); segarkan(); }
  document.addEventListener("click", (e) => { if (e.target.closest("#sppnMenuBtn, #psSppnBtn")) buka(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) segarkan(); });
  ["online", "offline"].forEach((n) => window.addEventListener(n, () => { if (lapis && diDaftar) daftar(); }));
  return { atur, buka, tutup };
})();
