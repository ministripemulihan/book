// book347 -- Daftar peserta lengkap (khusus Administrator). Data hanya di memori, tidak disimpan di HP.
window.SppnDaftar = (function () {
  const F = [["kota","Kota"],["kat","Kategori"],["usia","Usia"],["kel","Kelompok"],["kamar","Kamar"],["jk","Jenis kelamin"],["status","Status"],["jurusan","Jurusan"]];
  const WARNA = ["#4572a7","#aa4643","#89a54e","#71588f","#4198af","#db843d","#93a9cf","#d19392"];
  let D = [], pilih = {}, urut = "nama", grup = "kota", tab = "daftar", akar, isi;
  const el = (t, x, s) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (s) e.style.cssText = s; return e; };
  const banding = (a, b) => String(a).localeCompare(String(b), "id", { numeric: true });
  const hitung = (L, k) => { const m = new Map(); L.forEach((p) => m.set(p[k], (m.get(p[k]) || 0) + 1)); return [...m].sort((a, b) => b[1] - a[1] || banding(a[0], b[0])); };
  const rapi = (j) => { let s = String(j).trim().toLowerCase().replace(/\s+/g, " ").replace(/^managemen/, "manajemen").replace("bimbingan dan konseling", "bimbingan konseling"); return !s || s === "-" ? "-" : s === "dkv" ? "DKV" : s.replace(/\b\w/g, (c) => c.toUpperCase()); };
  function urai(wb) {
    const ws = wb.Sheets.Anggota; if (!ws) throw new Error('Tab "Anggota" tidak ada.');
    const [h, ...r] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
    const k = (re) => h.findIndex((v) => re.test(v));
    const c = { nama: k(/^nama lengkap/i), kota: k(/^lokal/i), kat: k(/^gembala/i), kamar: k(/akomodasi/i), kel: k(/^kelompok/i), jk: k(/kelamin/i), usia: k(/^usia/i), status: k(/^status/i), jurusan: k(/^jurusan/i) };
    return r.filter((x) => x[c.nama]).map((x) => { const p = {}; for (const n in c) p[n] = String(x[c[n]] ?? "").trim() || "-"; p.jurusan = rapi(p.jurusan); return p; });
  }
  const saring = () => D.filter((p) => F.every(([k]) => !pilih[k].size || pilih[k].has(p[k])));
  function batang(judul, baris, kunci) {
    isi.append(el("h3", judul)); const max = Math.max(1, ...baris.map((b) => b[1].length));
    baris.forEach(([n, L]) => {
      const w = el("div", null, "margin:5px 0"), g = el("div", null, "display:flex;height:14px;width:" + (L.length / max * 100) + "%");
      const bagi = ["PEMUDA","FT","GEMBALA"].map((t) => L.filter((p) => p.kat.toUpperCase() === t).length);
      bagi.forEach((v, i) => g.append(el("div", null, "flex:" + v + ";background:" + WARNA[i])));
      w.append(el("div", n + " : " + L.length + (kunci ? " (Pemuda " + bagi[0] + ", FT " + bagi[1] + ", Gembala " + bagi[2] + ")" : ""), "font-size:13px"), g); isi.append(w);
    });
  }
  const kelompokkan = (L, k) => { const m = {}; L.forEach((p) => (m[p[k]] = m[p[k]] || []).push(p)); return Object.entries(m); };
  const baris = (p) => el("div", p.nama + " · " + p.usia + " th · " + p.kat + " · " + p.kota + " · Kel " + p.kel + " · " + p.kamar + (p.jurusan !== "-" ? " · " + p.jurusan : ""), "padding:4px 0;border-bottom:1px solid #ddd;font-size:14px");
  function tampil() {
    const L = saring().sort((a, b) => banding(a[urut], b[urut]) || banding(a.nama, b.nama)); isi.replaceChildren(el("p", L.length + " dari " + D.length + " peserta", "font-weight:700"));
    if (tab === "daftar") {
      (grup ? kelompokkan(L, grup).sort((a, b) => banding(a[0], b[0])) : [["Semua", L]]).forEach(([n, g]) => {
        const ft = g.filter((p) => p.kat.toUpperCase() === "FT").length;
        isi.append(el("h3", n + " (" + g.length + (ft ? ", FT " + ft : "") + ")")); g.forEach((p) => isi.append(baris(p)));
      });
    } else if (tab === "grafik") {
      const semua = hitung(L, "kota"), atas = semua.slice(0, 7), lain = L.length - atas.reduce((t, x) => t + x[1], 0);
      if (lain) atas.push(["LAINNYA", lain]);
      let a = 0; const iris = atas.map((x, i) => { const d = a; a += x[1] / L.length * 100; return WARNA[i] + " " + d + "% " + a + "%"; });
      isi.append(el("h3", "Kota mayoritas peserta"), el("div", null, "width:220px;height:220px;border-radius:50%;background:conic-gradient(" + iris.join(",") + ")"));
      atas.forEach((x, i) => isi.append(el("div", "■ " + x[0] + " : " + x[1] + " (" + (x[1] / L.length * 100).toFixed(1) + "%)", "color:" + WARNA[i] + ";font-weight:700")));
      batang("Jumlah per kota (abjad): biru Pemuda, merah FT, hijau Gembala", kelompokkan(L, "kota").sort((a, b) => banding(a[0], b[0])), true);
    } else {
      const J = L.filter((p) => p.jurusan !== "-"), top = hitung(J, "jurusan").slice(0, 15).map((x) => x[0]), g = Object.fromEntries(kelompokkan(J, "jurusan"));
      batang("Top 15 jurusan (" + J.length + " orang mengisi jurusan)", top.map((n) => [n, g[n]]));
      top.forEach((n) => { const d = el("details"); d.append(el("summary", n + " : nama-nama")); g[n].forEach((p) => d.append(baris(p))); isi.append(d); });
      const sisa = J.filter((p) => !top.includes(p.jurusan)).sort((a, b) => banding(a.jurusan, b.jurusan));
      isi.append(el("h3", "Di luar Top 15 (" + sisa.length + " orang)")); sisa.forEach((p) => isi.append(el("div", p.jurusan + " : " + p.nama, "font-size:14px;padding:3px 0")));
    }
  }
  const tombol = (t, f) => { const b = el("button", t, "padding:8px 12px;margin:2px;border-radius:8px;border:1px solid #888"); b.onclick = f; return b; };
  function pilihan(nama, opsi, awal, f) { const s = el("select", null, "padding:8px;margin:2px"); s.setAttribute("aria-label", nama); opsi.forEach(([v, t]) => { const o = el("option", nama + ": " + t); o.value = v; s.append(o); }); s.value = awal; s.onchange = () => { f(s.value); tampil(); }; return s; }
  function susun() {
    pilih = Object.fromEntries(F.map(([k]) => [k, new Set()])); akar.replaceChildren();
    akar.append(tombol("✕ Tutup", tutup), tombol("Daftar", () => { tab = "daftar"; tampil(); }), tombol("Grafik", () => { tab = "grafik"; tampil(); }), tombol("Jurusan", () => { tab = "jurusan"; tampil(); }),
      tombol("📋 Salin nama", () => navigator.clipboard.writeText(saring().map((p) => p.nama).join("\n")).then(() => alert("Nama tersalin."), () => alert("Gagal menyalin."))), tombol("Hapus saringan", susun), el("br"),
      pilihan("Urut", [["nama","Nama"],["usia","Umur"],["kota","Kota"],["kel","Kelompok"],["kamar","Kamar"]], urut, (v) => urut = v),
      pilihan("Grup", [["","Tanpa"],["kota","Kota"],["kel","Kelompok"],["kamar","Kamar"],["kat","Kategori"],["usia","Umur"],["jurusan","Jurusan"]], grup, (v) => grup = v));
    F.forEach(([k, judul]) => {
      const d = el("details"), s = el("summary", judul), kotak = el("div", null, "max-height:200px;overflow:auto"); d.append(s, kotak);
      hitung(D, k).sort((a, b) => banding(a[0], b[0])).forEach(([v, n]) => { const l = el("label", null, "display:inline-block;margin:4px 10px 4px 0"), c = el("input"); c.type = "checkbox"; c.onchange = () => { c.checked ? pilih[k].add(v) : pilih[k].delete(v); s.textContent = judul + (pilih[k].size ? " (" + pilih[k].size + " dipilih)" : ""); tampil(); }; l.append(c, " " + v + " (" + n + ")"); kotak.append(l); });
      akar.append(d);
    });
    isi = el("div"); akar.append(isi); tampil();
  }
  const pakaiXlsx = async () => { if (window.XLSX) return; await new Promise((ok, no) => { const s = el("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; s.onload = ok; s.onerror = () => no(new Error("Pembaca Excel belum bisa diunduh, cek internet.")); document.head.append(s); }); };
  function tutup() { if (akar) akar.remove(); akar = null; D = []; }
  // book350: salinan di HP dikunci AES-GCM dengan password administrator, jadi bisa dibuka tanpa internet.
  const KUNCI = () => "bvp_sppn_daftar_" + currentUser;
  const b64 = (u) => { let s = ""; u.forEach((c) => (s += String.fromCharCode(c))); return btoa(s); };
  const dariB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const kunciAes = async (sandi, salt) => crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 200000, hash: "SHA-256" }, await crypto.subtle.importKey("raw", new TextEncoder().encode(sandi), "PBKDF2", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  async function simpan(sandi) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); const c = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await kunciAes(sandi, salt), new TextEncoder().encode(JSON.stringify(D))); localStorage.setItem(KUNCI(), JSON.stringify([b64(salt), b64(iv), b64(new Uint8Array(c))])); }
  async function muat(sandi) { const [salt, iv, c] = JSON.parse(localStorage.getItem(KUNCI())).map(dariB64); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await kunciAes(sandi, salt), c))); }
  const hapus = () => { try { Object.keys(localStorage).filter((k) => k.startsWith("bvp_sppn_daftar_")).forEach((k) => localStorage.removeItem(k)); } catch (e) {} };
  const kirim = async (o) => (await fetch(CONFIG.APPS_SCRIPT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ username: currentUser }, o)) })).json();
  const pesan = (t) => { if (akar) akar.replaceChildren(el("p", "⚠️ " + t), tombol("✕ Tutup", tutup)); };
  async function selesai(sandi) { try { await simpan(sandi); } catch (e) { alert("Data tampil, tetapi gagal disimpan untuk offline."); } susun(); akar.prepend(tombol("🔄 Perbarui data", () => buka(true))); }
  async function buka(baru) {
    tutup(); const sandi = prompt("Password administrator (" + currentUser + "):"); if (!sandi) return;
    akar = el("div", "⏳ Memuat data…", "position:fixed;inset:0;z-index:2147483600;overflow:auto;background:#fff;color:#111;padding:10px;font-family:system-ui"); document.body.append(akar);
    const ada = !!localStorage.getItem(KUNCI());
    if (ada && baru !== true) { try { D = await muat(sandi); susun(); akar.prepend(tombol("🔄 Perbarui data", () => buka(true))); return; } catch (e) {} }
    let r;
    try { r = await kirim({ type: "sppn_rekap", password: sandi }); }
    catch (e) { return pesan(ada ? "Password salah, atau perlu internet untuk memperbarui data." : "Belum ada data di HP ini. Buka sekali saat ada internet."); }
    try {
      if (r.ok) { await pakaiXlsx(); D = urai(XLSX.read(r.data, { type: "base64" })); return selesai(sandi); }
      // Pesan ini hanya muncul SETELAH server menerima password administrator.
      if (r.error !== "Data SPPN tidak aktif.") return pesan(r.error || "Ditolak server.");
      const f = el("input"), ket = el("p", ""); f.type = "file"; f.accept = ".xlsx";
      f.onchange = async () => {
        try {
          await pakaiXlsx(); const buf = await f.files[0].arrayBuffer(); D = urai(XLSX.read(buf)); await selesai(sandi);
          if (confirm("Simpan juga rekap ini ke server, supaya HP lain cukup memasukkan password?")) { const s = await kirim({ type: "sppn_simpan", password: sandi, data: b64(new Uint8Array(buf)) }); alert(s.ok ? "Tersimpan di server." : s.error || "Server menolak."); }
        } catch (x) { ket.textContent = "⚠️ " + x.message; }
      };
      akar.replaceChildren(el("p", "Password benar, tetapi rekap belum ada di server. Cukup sekali: pilih file Excel (tab Anggota)."), f, ket, tombol("✕ Tutup", tutup));
    } catch (e) { pesan(e.message); }
  }
  return { buka, tutup, hapus };
})();
