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
    return r.filter((x) => x[c.nama]).map((x) => { const p = {}; for (const n in c) p[n] = String(x[c[n]] ?? "").trim() || "-"; p.jurusan = rapi(p.jurusan); p.hp = String(x[k(/no\.? ?hp/i)] ?? "").trim(); p.semua = h.map((t, i) => [String(t).replace(/\n/g, " "), String(x[i] ?? "").trim() || "-"]); return p; });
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
  // book351: tombol WA dan ⓘ seperti daftar model lama.
  const nomorWa = (v) => { let n = String(v).split(/[\/,;&]|atau/i)[0].replace(/\D/g, ""); if (n.startsWith("620")) n = "62" + n.slice(3); else if (n.startsWith("0")) n = "62" + n.slice(1); else if (n.startsWith("8")) n = "62" + n; return n.length >= 10 && n.length <= 15 ? n : ""; };
  function wa(p, teks) {
    const a = el("a", teks, "flex:none;padding:7px 11px;border-radius:16px;background:#128c4a;color:#fff;font-weight:600;text-decoration:none"), jam = new Date().getHours();
    const salam = "Selamat " + (jam < 11 ? "pagi" : jam < 15 ? "siang" : jam < 18 ? "sore" : "malam") + " " + (p.jk === "Perempuan" ? "sdri" : "sdr") + " " + p.nama + (p.kota !== "-" ? ", dari Lokal " + p.kota : "") + ".";
    a.href = "https://wa.me/" + nomorWa(p.hp);
    a.onclick = () => { a.href = "https://wa.me/" + nomorWa(p.hp) + "?text=" + encodeURIComponent((window.SppnPeserta && SppnPeserta.pesanUntuk(p.nama)) || salam); }; a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("aria-label", "WhatsApp " + p.nama); return a;
  }
  function info(p) {
    const w = el("div", null, "position:fixed;inset:0;z-index:2147483647;overflow:auto;background:#fff;color:#1c2352;padding:16px");
    w.append(tombol("✕ Tutup", () => w.remove()), el("h2", p.nama));
    if (nomorWa(p.hp)) { const t = el("a", "📞 Telepon", "margin-left:8px"); t.href = "tel:+" + nomorWa(p.hp); w.append(wa(p, "💬 WhatsApp"), t); }
    [["kel", "👥 Anggota kelompok "], ["kamar", "🛏️ Anggota kamar "]].forEach(([k, judul]) => {
      if (p[k] === "-") return; const g = D.filter((x) => x[k] === p[k]);
      w.append(el("h3", judul + p[k] + " (" + g.length + " orang)"));
      g.forEach((x) => w.append(el("div", x.nama + " (" + x.usia + " th, " + x.kota + ")", x === p ? "font-weight:700" : "")));
    });
    w.append(el("p", "📍 Lokal " + p.kota + ": " + D.filter((x) => x.kota === p.kota).length + " peserta", "font-weight:700"));
    p.semua.forEach(([t, v]) => { const d = el("div", null, "border-bottom:1px solid #e8b04a;padding:6px 0"); d.append(el("small", t, "display:block;color:#666"), el("b", v)); w.append(d); });
    akar.append(w);
  }
  function baris(p) {
    const r = el("div", null, "display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid #ddd"), t = el("div", null, "flex:1;min-width:0");
    t.append(el("div", p.nama, "font-weight:600;font-size:14px"));
    ["Lokal " + p.kota + " · " + p.usia + " th · " + p.kat, "Kelompok " + p.kel + " · Kamar " + p.kamar + (p.jurusan !== "-" ? " · " + p.jurusan : ""), "HP " + (p.hp || "-")].forEach((x) => t.append(el("div", x, "font-size:12px;color:#666")));
    r.append(t); if (nomorWa(p.hp)) r.append(wa(p, "WA"));
    const i = el("button", "i", "flex:none;width:30px;height:30px;border-radius:50%;border:1.5px solid #1c2352;background:#fff;color:#1c2352;font:italic 700 16px Georgia,serif");
    i.setAttribute("aria-label", "Info " + p.nama); i.onclick = () => info(p); r.append(i); return r;
  }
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
      isi.append(el("h3", "Di luar Top 15 (" + sisa.length + " orang)")); sisa.forEach((p) => isi.append(baris(p)));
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
  function tutup() { if (akar) akar.remove(); akar = null; }
  // book352: SATU password membuka 4 menu. Isi rekap dikunci AES-GCM di HP (IndexedDB), bisa offline.
  let terbuka = null; // pemilik data yang sudah dibuka pada sesi ini
  const db = () => new Promise((ok, no) => { const q = indexedDB.open("bvp_sppn_vault", 1); q.onupgradeneeded = () => q.result.createObjectStore("v"); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const idb = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction("v", mode), q = f(t.objectStore("v")); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = () => no(t.error); }); };
  const kunciAes = async (sandi, salt) => crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 200000, hash: "SHA-256" }, await crypto.subtle.importKey("raw", new TextEncoder().encode(sandi), "PBKDF2", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  const hapus = () => { terbuka = null; D = []; idb("readwrite", (o) => o.clear()).catch(() => {}); };
  const kirim = async (o) => (await fetch(CONFIG.APPS_SCRIPT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ username: currentUser }, o)) })).json();
  const b64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };

  // Ubah satu file rekap menjadi data untuk keempat menu.
  function olah(wb) {
    const lembar = (n) => (wb.Sheets[n] ? XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: "" }) : []);
    const norm = (v) => String(v).replace(/[\u200b-\u200f\u2060\ufeff]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
    const [ha, ...ra] = lembar("Anggota"), [hs = [], ...rs] = lembar("Semua Peserta");
    const na = ha.findIndex((v) => /^nama lengkap/i.test(v)), ns = hs.findIndex((v) => /^nama lengkap/i.test(v));
    const tambah = hs.map((v, i) => [String(v), i]).filter(([v]) => v && !ha.some((x) => norm(x) === norm(v)));
    const lain = new Map(rs.map((r) => [norm(r[ns]), r]));
    const kolom = ha.map(String).concat(tambah.map((t) => t[0]));
    const semua = ra.filter((r) => String(r[na] || "").trim()).map((r) => { const x = lain.get(norm(r[na])) || []; return ha.map((_, i) => String(r[i] ?? "")).concat(tambah.map(([, i]) => String(x[i] ?? ""))); });
    const tr = kolom.findIndex((k) => /transportasi ke bdi/i.test(k));
    const bus = semua.filter((r) => tr >= 0 && /surabaya/i.test(r[tr]));
    const al = lembar("Daftar Alergi"), i = al.findIndex((r) => norm(r[0]) === "no"), jenis = [];
    if (i >= 0) {
      const h = al[i], n = h.findIndex((v) => /^nama/i.test(v)), a = h.findIndex((v) => /alergi/i.test(v)), orang = al.slice(i + 1).filter((r) => String(r[n] || "").trim());
      h.forEach((label, k) => { if (k <= a || !String(label).trim()) return; const g = orang.filter((r) => String(r[k] || "").trim()).map((r) => r[n]); if (g.length) jenis.push([String(label), g]); });
      orang.filter((r) => !h.some((_, k) => k > a && String(r[k] || "").trim()) && String(r[a] || "").trim()).forEach((r) => jenis.push([String(r[a]), [r[n]]]));
    }
    return { D: urai(wb), lama: { daftar: [{ nama: "Semua Peserta", kolom, baris: semua }], bus: [{ nama: "Ikut pengaturan Surabaya", kolom, baris: bus }], dibuat: Date.now() }, alergi: jenis };
  }
  function pakai(v) {
    D = v.D; terbuka = currentUser;
    if (window.SppnPeserta) SppnPeserta.isi(v.lama);
    if (window.SppnMenu && v.alergi.length) SppnMenu.taruhAlergi(v.alergi);
  }
  async function simpan(sandi, v) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const c = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await kunciAes(sandi, salt), new TextEncoder().encode(JSON.stringify(v)));
    await idb("readwrite", (o) => o.put({ salt, iv, c }, currentUser));
  }
  const tirai = () => { akar = el("div", "⏳ Memuat data…", "position:fixed;inset:0;z-index:2147483600;overflow:auto;background:#fff;color:#111;padding:10px;font-family:system-ui"); document.body.append(akar); };
  const pesanGalat = (t) => { if (akar) akar.replaceChildren(el("p", "⚠️ " + t), tombol("✕ Tutup", tutup)); };

  // Jalankan "lanjut" setelah data terbuka. Password hanya diminta sekali per sesi.
  async function dengan(lanjut, baru) {
    if (terbuka === currentUser && !baru) return lanjut();
    const sandi = prompt("Password administrator (" + currentUser + "):"); if (!sandi) return;
    if (akar) akar.remove(); tirai();
    const jadi = async (v, awet) => { pakai(v); if (awet) { try { await simpan(sandi, v); } catch (e) { alert("Data tampil, tetapi gagal disimpan untuk offline."); } } tutup(); lanjut(); };
    let ada = null; try { ada = await idb("readonly", (o) => o.get(currentUser)); } catch (e) {}
    if (ada && !baru) { try { const t = await crypto.subtle.decrypt({ name: "AES-GCM", iv: ada.iv }, await kunciAes(sandi, ada.salt), ada.c); return jadi(JSON.parse(new TextDecoder().decode(t))); } catch (e) {} }
    let r;
    try { r = await kirim({ type: "sppn_rekap", password: sandi }); }
    catch (e) { return pesanGalat(ada ? "Password salah, atau perlu internet untuk memperbarui data." : "Belum ada data di HP ini. Buka sekali saat ada internet."); }
    try {
      if (r.ok) { await pakaiXlsx(); return jadi(olah(XLSX.read(r.data, { type: "base64" })), true); }
      // Pesan ini hanya muncul SETELAH server menerima password administrator.
      if (r.error !== "Data SPPN tidak aktif.") return pesanGalat(r.error || "Ditolak server.");
      const f = el("input"), ket = el("p", ""); f.type = "file"; f.accept = ".xlsx";
      f.onchange = async () => {
        try {
          await pakaiXlsx(); const buf = await f.files[0].arrayBuffer(), v = olah(XLSX.read(buf));
          if (confirm("Simpan rekap ini ke server, supaya HP lain cukup memasukkan password?")) { const s = await kirim({ type: "sppn_simpan", password: sandi, data: b64(new Uint8Array(buf)) }); alert(s.ok ? "Tersimpan di server." : s.error || "Server menolak."); }
          await jadi(v, true);
        } catch (x) { ket.textContent = "⚠️ " + x.message; }
      };
      akar.replaceChildren(el("p", "Password benar, tetapi rekap belum ada di server. Cukup sekali: pilih file Excel rekap."), f, ket, tombol("✕ Tutup", tutup));
    } catch (e) { pesanGalat(e.message); }
  }
  function buka() { if (akar) akar.remove(); tirai(); susun(); akar.prepend(tombol("🔄 Perbarui data", () => { tutup(); dengan(buka, true); })); }
  // book353: upload sekali ke server, HP lain tinggal mengambil.
  function unggah() {
    const sandi = prompt("Password administrator (" + currentUser + "):"); if (!sandi) return;
    if (akar) akar.remove(); tirai();
    const f = el("input"), ket = el("p", "", "font-weight:700;white-space:pre-wrap"); f.type = "file"; f.accept = ".xlsx";
    f.onchange = async () => {
      if (!f.files[0]) return;
      try {
        ket.textContent = "⏳ Mengunggah…"; await pakaiXlsx();
        const buf = await f.files[0].arrayBuffer(), v = olah(XLSX.read(buf)), data = b64(new Uint8Array(buf));
        const s = await kirim({ type: "sppn_simpan", password: sandi, data });
        if (!s.ok) throw new Error(s.error || "Server menolak.");
        const cek = await kirim({ type: "sppn_rekap", password: sandi });
        if (!cek.ok) throw new Error("Terkirim, tetapi belum bisa diambil: " + (cek.error || "ditolak") + " Periksa saklar SPPN.");
        if (cek.data !== data) throw new Error("File di server tidak sama dengan yang dikirim. Coba ulangi.");
        pakai(v); await simpan(sandi, v);
        ket.textContent = "✅ Tersimpan di server (" + v.D.length + " peserta).\nDi HP lain: tekan \"Ambil data dari server\".";
      } catch (e) { ket.textContent = "⚠️ GAGAL: " + e.message; }
    };
    akar.replaceChildren(el("h3", "Upload rekap Excel ke server"), f, ket, tombol("✕ Tutup", tutup));
  }
  const ambil = () => dengan(() => alert("Data terbaru sudah ada di HP ini (" + D.length + " peserta). Bisa dipakai offline."), true);

  return { buka, dengan, tutup, hapus, unggah, ambil };
})();
