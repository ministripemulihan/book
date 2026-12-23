// book313 -- Menu SPPN (khusus Administrator): 12 file folder sppn/ dalam 1 menu, ramah HP, dengan saklar aktif/nonaktif dari server.
window.SppnMenu = (function () {
  const KUNCI = "bvp_sppn_aktif"; // "tidak" = nonaktif (dibaca juga oleh halaman di folder sppn/)
  const HALAMAN = [["🗺️", "Peta peserta", "peta-sppn.html"], ["🪑", "Kursi", "kursi.html"], ["🍽️", "Menu makan", "menu-sppn.html"], ["🚌", "Bus", "bus.html"],
    ["🎲", "Games", "game-sppn.html"], ["🎯", "Games dadu", "game-sppn-dadu.html"], ["🏛️", "Denah hall", "denah-hall.jpg"], ["📍", "Peta Immanuel", "peta-immanuel.jpg"]];
  const DATA = ["data-indonesia.js", "data-penduduk.js", "peta-bdi.js", "peta-kota.js"];
  let lapis, admin = false;
  const aktif = () => { try { return localStorage.getItem(KUNCI) !== "tidak"; } catch (e) { return true; } };
  const simpan = (a) => { try { localStorage.setItem(KUNCI, a ? "ya" : "tidak"); } catch (e) {} };
  const kirim = async (isi) => (await fetch(CONFIG.APPS_SCRIPT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ username: currentUser }, isi)) })).json();
  const buat = (tag, teks, gaya) => { const e = document.createElement(tag); if (teks) e.textContent = teks; if (gaya) e.style.cssText = gaya; return e; };
  const tombol = (teks, gaya, aksi) => { const b = buat("button", teks, "font:700 18px system-ui,sans-serif;border:2px solid #e8692c;border-radius:12px;padding:14px 10px;background:#fff;color:#1c2352;cursor:pointer;" + (gaya || "")); b.type = "button"; b.onclick = aksi; return b; };

  // Sembunyikan / tampilkan bagian SPPN di Studio sesuai saklar & level.
  function terapkan() {
    const boleh = admin && aktif();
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
    try { const r = await kirim({ type: "sppn_status" }); if (r.ok && typeof r.aktif === "boolean") { const lama = aktif(); simpan(r.aktif); terapkan(); if (lapis && lama !== r.aktif) daftar(); } } catch (e) {} // offline: pakai status terakhir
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
    lapis.replaceChildren();
    const atas = buat("div", "", "display:flex;gap:10px;align-items:center;padding:6px 8px;background:#e8692c;color:#fff");
    atas.append(tombol("‹ Menu SPPN", "padding:8px 12px;font-size:16px", daftar), buat("b", judul, "font:700 18px system-ui,sans-serif"));
    const isi = buat("iframe", "", "flex:1;width:100%;border:0;background:#fdf6dc"); isi.src = "sppn/" + file; isi.title = judul;
    lapis.append(atas, isi);
  }

  function daftar() {
    lapis.replaceChildren();
    const badan = buat("div", "", "overflow:auto;padding:16px;width:100%;max-width:560px;margin:0 auto;box-sizing:border-box;font:16px system-ui,sans-serif");
    const atas = buat("div", "", "display:flex;justify-content:space-between;align-items:center;gap:10px");
    atas.append(buat("h2", "🎪 Menu SPPN", "margin:0"), tombol("✕ Tutup", "padding:8px 12px;font-size:16px", tutup));
    badan.append(atas);
    if (aktif()) {
      badan.append(buat("p", "⚠️ Data sensitif (nama, alergi, nomor HP). Jangan difoto atau dibagikan.", "font-weight:700;color:#b91c1c"));
      const kisi = buat("div", "", "display:grid;grid-template-columns:1fr 1fr;gap:12px");
      HALAMAN.forEach(([ikon, nama, file]) => kisi.append(tombol(ikon + " " + nama, "min-height:76px", () => bingkai(nama, file))));
      badan.append(kisi, buat("p", "4 file data dipakai otomatis oleh Peta peserta: " + DATA.join(", ") + "."));
    } else badan.append(buat("p", "SPPN sedang nonaktif. Ke-12 file tidak bisa dibuka dari aplikasi.", "font-weight:700"));
    badan.append(tombol(aktif() ? "⛔ Nonaktifkan SPPN" : "✅ Aktifkan SPPN", "width:100%;margin-top:16px", ubah));
    lapis.append(badan);
  }

  function buka() {
    if (!admin) return;
    if (!lapis) { lapis = buat("div", "", "position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#fdf6dc;color:#1c2352"); document.body.append(lapis); daftar(); }
    segarkan();
  }
  function tutup() { if (lapis) lapis.remove(); lapis = null; }

  function atur(isAdmin) { admin = !!isAdmin; terapkan(); segarkan(); }
  document.addEventListener("click", (e) => { if (e.target.closest("#sppnMenuBtn, #psSppnBtn")) buka(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) segarkan(); });
  return { atur, buka, tutup };
})();
