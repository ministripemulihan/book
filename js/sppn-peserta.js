// book315 -- Daftar pendaftaran & Peserta bis Surabaya (Menu SPPN, khusus Administrator).
// book316 -- tombol WhatsApp/telepon, pesan otomatis, pencarian per kolom, filter.
// Data ada di sppn/data-peserta.enc (terenkripsi AES-256-GCM). Tidak ada nama/nomor HP dalam bentuk terbaca di file aplikasi.
window.SppnPeserta = (function () {
  const FILE = "sppn/data-peserta.enc";
  let data = null, pemilik = "";
  const buat = (tag, teks, gaya) => { const e = document.createElement(tag); if (teks) e.textContent = teks; if (gaya) e.style.cssText = gaya; return e; };
  const tombol = (teks, gaya, aksi) => { const b = buat("button", teks, "font:700 16px -apple-system,BlinkMacSystemFont,Inter,Roboto,sans-serif;border:2px solid #e8692c;border-radius:12px;padding:10px 12px;background:#fff;color:#1c2352;cursor:pointer;" + (gaya || "")); b.type = "button"; b.onclick = aksi; return b; };
  const isian = "width:100%;box-sizing:border-box;font:18px -apple-system,BlinkMacSystemFont,Inter,Roboto,sans-serif;padding:12px;border:2px solid #e8692c;border-radius:12px;background:#fff;color:#1c2352";

  const LOKAL = "bvp_sppn_enc";
  let sandi = "";
  const turunkan = async (kode, salt, guna) => {
    const bahan = await crypto.subtle.importKey("raw", new TextEncoder().encode(kode.toUpperCase().replace(/[^A-Z0-9]/g, "")), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 }, bahan, { name: "AES-GCM", length: 256 }, false, [guna]);
  };
  const buka_ = async (b, kode) => JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(16, 28) }, await turunkan(kode, b.slice(0, 16), "decrypt"), b.slice(28))));
  async function dekripsi(kode) {
    let lokal = null, pusat = null, galat = null;
    try { const t = localStorage.getItem(LOKAL); if (t) lokal = await buka_(Uint8Array.from(atob(t), (c) => c.charCodeAt(0)), kode); } catch (e) {}
    try {
      const r = await fetch(FILE);
      if (!r.ok) throw new Error("file");
      pusat = await buka_(new Uint8Array(await r.arrayBuffer()), kode);
    } catch (e) { galat = e; }
    if (!lokal && !pusat) throw galat;
    sandi = kode;
    return lokal && (!pusat || (lokal.dibuat || 0) > (pusat.dibuat || 0)) ? lokal : pusat;
  }
  async function enkripsi(obj) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const isi = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await turunkan(sandi, salt, "encrypt"), new TextEncoder().encode(JSON.stringify(obj))));
    const b = new Uint8Array(28 + isi.length); b.set(salt); b.set(iv, 16); b.set(isi, 28);
    return b;
  }
  async function dariExcel(file) {
    if (!window.XLSX) await new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; sc.onload = ok; sc.onerror = () => no(new Error("pembaca Excel belum bisa diunduh, cek internet")); document.head.append(sc); });
    const wb = XLSX.read(await file.arrayBuffer());
    const ws = wb.Sheets["Anggota"] || wb.Sheets["Semua Peserta"]; // book321: tab Anggota memuat Lokal & Lokasi Akomodasi
    if (!ws) throw new Error('tab "Anggota" / "Semua Peserta" tidak ada');
    const [kolom, ...baris] = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "" });
    const batal = kolom.findIndex((k) => /batal/i.test(k));
    const isi = baris.filter((r) => String(r[1] || "").trim() && !String(r[batal] || "").trim()).map((r) => kolom.map((k, i) => String(r[i] == null ? "" : r[i])));
    if (!isi.length) throw new Error("tidak ada data peserta");
    const baru = Object.assign({}, data, { daftar: [{ nama: "Semua Peserta", kolom: kolom.map(String), baris: isi }], dibuat: Date.now() });
    const b = await enkripsi(baru);
    let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
    localStorage.setItem(LOKAL, btoa(t));
    data = baru;
    return b;
  }

  const hapus = () => { data = null; };

  // ---------- book316: kenali kolom dari judulnya ----------
  // [kunci, label, pola judul]. Urutan penting: satu kolom hanya dipakai satu kali.
  const BIDANG = [
    ["nama", "Nama", [/^nama( lengkap| peserta| anggota)?$/, /^nama(?!.*(kampus|ortu|orang tua|wali|darurat|lokal|univ))/]],
    ["hp", "No. HP", [/(no\.?|nomor) ?(hp|telp|telepon|wa|whats)|whats ?app|handphone|\bhp\b/]],
    ["jk", "Jenis kelamin", [/jenis kelamin|^l ?\/ ?p$|saudara ?\/ ?i|gender|^jk$/]],
    ["tahun", "Tahun masuk kampus", [/tahun masuk|thn\.? masuk|angkatan|tahun kuliah/]],
    ["status", "Status mahasiswa", [/status.*(mahasiswa|peserta)|mahasiswa|^status$/]],
    ["kategori", "Kategori", [/kategori/]],
    ["jurusan", "Jurusan", [/jurusan|program studi|prodi/]],
    ["kampus", "Kampus", [/kampus|universitas|perguruan/]],
    ["usia", "Usia", [/\busia\b|\bumur\b/]],
    ["lahir", "Tanggal lahir", [/(tanggal|tgl\.?|tempat.*) ?lahir|^ttl$/]],
    ["kamar", "Kamar", [/lokasi akomodasi/, /tempat akomodasi|\bkamar\b/]],
    ["akomodasi", "Akomodasi", [/^akomodasi|penginapan/]],
    ["kelompok", "Kelompok", [/kelompok/]],
    ["lokal", "Lokal", [/\blokal\b|^gereja/]],
    ["kota", "Kota", [/\bkota\b/]],
    ["distrik", "Distrik", [/distrik|wilayah/]],
  ];
  const ORANG_LAIN = /ortu|orang ?tua|wali|darurat|ayah|\bibu\b|penanggung|pendamping|keluarga/;
  const rapi = (t) => String(t || "").toLowerCase().replace(/\s+/g, " ").trim();
  const simpananJson = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const taruhJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const KUNCI_KOLOM = "bvp_sppn_kolom", KUNCI_PESAN = "bvp_sppn_pesan";

  function petaKolom(s) {
    const judul = s.kolom.map(rapi), pakai = new Set(), peta = {};
    const manual = simpananJson(KUNCI_KOLOM)[s.nama] || {};
    Object.entries(manual).forEach(([k, j]) => { const i = judul.indexOf(j); peta[k] = i; if (i >= 0) pakai.add(i); });
    BIDANG.forEach(([k, , pola]) => {
      if (k in peta) return;
      peta[k] = -1;
      for (const p of pola) {
        const i = judul.findIndex((j, n) => !pakai.has(n) && p.test(j) && !(k === "hp" && ORANG_LAIN.test(j)));
        if (i >= 0) { peta[k] = i; pakai.add(i); break; }
      }
    });
    if (peta.nama < 0) peta.nama = Math.min(1, s.kolom.length - 1);
    return peta;
  }

  const jenisKelamin = (v) => { const t = rapi(v); return /^(l|lk|laki.*|pria|saudara|b)$/.test(t) ? "Laki-laki" : /^(p|pr|perempuan|wanita|saudari|s)$/.test(t) ? "Perempuan" : ""; };
  function umurDari(v) {
    const t = rapi(v), BLN = ["jan", "feb", "mar", "apr", "mei", "jun", "jul", "agu", "sep", "okt", "nov", "des"];
    let m, y, b, h;
    if ((m = t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) [, y, b, h] = m;
    else if ((m = t.match(/(\d{1,2})[\/.\- ](\d{1,2})[\/.\- ](\d{4})/))) [, h, b, y] = m;
    else if ((m = t.match(/(\d{1,2})[\- ]([a-z]{3})[a-z]*[\- ](\d{4})/))) { [, h, , y] = m; b = BLN.indexOf(m[2].replace("may", "mei").replace("aug", "agu").replace("oct", "okt").replace("dec", "des")) + 1; }
    else return 0;
    const n = new Date(); let u = n.getFullYear() - y;
    if (n.getMonth() + 1 < +b || (n.getMonth() + 1 === +b && n.getDate() < +h)) u--;
    return u > 0 && u < 120 ? u : 0;
  }
  const tahunDari = (v) => { const m = String(v).match(/\b(19|20)\d\d\b/); return m ? +m[0] : 0; };

  // Nomor untuk wa.me: 08xx / 8xx / +62 / 62(0)8xx -> 628xx
  function nomorWa(v) {
    let n = String(v).replace(/\D/g, "");
    if (n.startsWith("00")) n = n.slice(2);
    if (n.startsWith("620")) n = "62" + n.slice(3);
    else if (n.startsWith("0")) n = "62" + n.slice(1);
    else if (n.startsWith("8")) n = "62" + n;
    return n.length >= 10 && n.length <= 15 ? n : "";
  }
  const pecahNomor = (v) => String(v || "").split(/[\/,;&\n]|\batau\b/i).map((x) => x.trim()).filter((x) => nomorWa(x));
  const kunciNama = (n) => rapi(n).replace(/[^a-z0-9 ]/g, "");

  // Susun data tiap baris + lengkapi yang kosong dari sheet lain dan dari Excel rekap (Peta peserta).
  function susun() {
    const semua = [], peta = new Map();
    [].concat(data.daftar || [], data.bus || []).forEach((s) => {
      const p = petaKolom(s);
      s.baris.forEach((r) => {
        const o = {};
        BIDANG.forEach(([k]) => { o[k] = p[k] >= 0 ? String(r[p[k]] || "").trim() : ""; });
        o.jk = jenisKelamin(o.jk);
        o.kolomHp = p.hp;
        peta.set(r, o); semua.push(o);
      });
    });
    let rekap = []; try { rekap = JSON.parse(localStorage.getItem("peta_anggota")) || []; } catch (e) {}
    let daftarHp = []; try { daftarHp = JSON.parse(localStorage.getItem("peta_hp")) || []; } catch (e) {}
    const hpRekap = new Map(daftarHp.map(([n, h]) => [kunciNama(n), h]));
    const indeks = new Map();
    const gabung = (nama, isi) => {
      const k = kunciNama(nama); if (!k) return;
      const g = indeks.get(k) || { nama };
      Object.entries(isi).forEach(([f, v]) => { if (v && !g[f]) g[f] = v; });
      indeks.set(k, g);
    };
    const kodeKamar = (v) => rapi(String(v || "").split("·")[0]);
    const kamarSah = (v) => (v && !/pribadi|gereja|^-+$/i.test(v) ? v : "");
    semua.forEach((o) => gabung(o.nama, o));
    rekap.forEach(([nama, akomodasi, kelompok, jk, lokal]) => gabung(nama, { akomodasi, kelompok, lokal, jk: jk === "B" ? "Laki-laki" : jk === "S" ? "Perempuan" : "" }));
    semua.forEach((o) => {
      const g = indeks.get(kunciNama(o.nama)) || {};
      BIDANG.forEach(([k]) => { if (!o[k] && g[k]) o[k] = g[k]; });
      o.kamar = kamarSah(o.kamar);
      const baru = hpRekap.get(kunciNama(o.nama));
      if (baru) o.hp = baru; // nomor dari Excel rekap terbaru lebih diutamakan
      o.umur = parseInt(o.usia, 10) || umurDari(o.lahir);
      o.masuk = tahunDari(o.tahun);
    });
    const kelompok = new Map();
    indeks.forEach((g) => { if (g.kelompok) { const k = rapi(g.kelompok); if (!kelompok.has(k)) kelompok.set(k, []); kelompok.get(k).push(g.nama); } });
    // book320: kamar dari rekap terbaru diutamakan; anggota kamar & jumlah per lokal/kota
    const kamarRekap = new Map(rekap.map(([n, k]) => [kunciNama(n), kamarSah(k)]));
    semua.forEach((o) => { o.kamar = o.kamar || kamarRekap.get(kunciNama(o.nama)) || ""; });
    const kamar = new Map();
    indeks.forEach((g, n) => {
      const k = kodeKamar(kamarSah(g.kamar) || kamarRekap.get(n)); if (!k) return;
      if (!kamar.has(k)) kamar.set(k, []); kamar.get(k).push(g.nama);
    });
    const hitung = { lokal: new Map(), kota: new Map(), distrik: new Map() };
    (data.daftar || []).forEach((s) => s.baris.forEach((r) => {
      const o = peta.get(r);
      Object.entries(hitung).forEach(([f, m]) => {
        const k = rapi(o[f]); if (!k || k === "-") return;
        if (!m.has(k)) m.set(k, new Set()); m.get(k).add(kunciNama(o.nama));
      });
    }));
    return { peta, semua, kelompok, kamar, hitung, kodeKamar };
  }

  // ---------- pesan WhatsApp ----------
  const POLA = "Selamat {waktu} {sapaan} {nama}, dari Lokal {lokal}, Distrik {distrik}.\nPerkenalkan, saya {pengirim} dari {asal}.\n\nStatus: {status}\nKategori: {kategori}\nKampus: {kampus}\nTahun masuk: {tahun}\nJurusan: {jurusan}\nUsia: {usia}\nAkomodasi: {akomodasi}\nKelompok: {kelompok}\nAnggota kelompok:\n{anggota}";
  const setelan = () => Object.assign({ pengirim: currentUser || "", asal: "", pola: POLA }, simpananJson(KUNCI_PESAN + ":" + currentUser));

  function pesan(o, kelompok) {
    const s = setelan(), jam = new Date().getHours();
    const anggota = (kelompok.get(rapi(o.kelompok)) || []).filter((n) => kunciNama(n) !== kunciNama(o.nama));
    const isi = {
      waktu: jam < 11 ? "pagi" : jam < 15 ? "siang" : jam < 18 ? "sore" : "malam",
      sapaan: o.jk === "Perempuan" ? "sdri" : "sdr",
      nama: o.nama, lokal: o.lokal, distrik: o.distrik, kota: o.kota, pengirim: s.pengirim, asal: s.asal,
      status: o.status, kategori: o.kategori, kampus: o.kampus, tahun: o.tahun, jurusan: o.jurusan,
      usia: o.umur ? o.umur + " tahun" : "", akomodasi: o.akomodasi, kelompok: o.kelompok,
      anggota: anggota.map((n, i) => (i + 1) + ". " + n).join("\n"),
    };
    // Bagian yang datanya kosong dibuang, supaya pesan tidak berisi "Lokal ," atau "Kampus: -".
    const kosong = (k) => k in isi && !String(isi[k]).replace(/^-+$/, "");
    const ganti = (t) => t.replace(/\{(\w+)\}/g, (m, k) => (k in isi ? isi[k] : m));
    return s.pola.split("\n").map((baris) => {
      baris = baris.replace(/,? (dari )?(Lokal|Distrik|Kota) \{(lokal|distrik|kota)\}/g, (m, d, l, k) => (kosong(k) ? "" : m));
      baris = baris.replace(/ dari \{asal\}/g, (m) => (kosong("asal") ? "" : m));
      const perlu = [...baris.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      if (perlu.length === 1 && kosong(perlu[0])) return null;
      return ganti(baris);
    }).filter((b) => b !== null).join("\n").replace(/\n?Anggota kelompok:\s*$/i, "").trim();
  }

  // Tombol 💬 WhatsApp dan 📞 telepon untuk satu isi sel nomor HP.
  function tombolHubungi(nilai, o, kelompok, pribadi) {
    const kotak = buat("div", "", "display:flex;flex-wrap:wrap;gap:6px;margin-top:4px");
    const gaya = "display:inline-block;padding:6px 11px;border-radius:16px;color:#fff;font:600 13px -apple-system,BlinkMacSystemFont,Inter,Roboto,sans-serif;text-decoration:none;white-space:nowrap;";
    const semua = pecahNomor(nilai);
    semua.forEach((n) => {
      const ekor = semua.length > 1 ? " " + n.slice(-4) : "";
      const wa = buat("a", "💬 WhatsApp" + ekor, gaya + "background:#128c4a");
      wa.target = "_blank"; wa.rel = "noopener noreferrer";
      const isiLink = () => { wa.href = "https://wa.me/" + nomorWa(n) + "?text=" + encodeURIComponent(pribadi ? pesan(o, kelompok) : "Selamat siang."); };
      wa.href = "https://wa.me/" + nomorWa(n);
      wa.onclick = (e) => { e.stopPropagation(); isiLink(); };
      const telp = buat("a", "📞 Telepon" + ekor, gaya + "background:#1c2352");
      telp.href = "tel:+" + nomorWa(n); telp.onclick = (e) => e.stopPropagation();
      kotak.append(wa, telp);
    });
    return kotak;
  }

  function layar(wadah, jenis, kembali) {
    if (pemilik !== currentUser) { data = null; pemilik = currentUser; }
    const judul = jenis === "bus" ? "🚌 Peserta bis Surabaya" : "📋 Daftar pendaftaran";
    const halaman = buat("div", "", "display:flex;flex-direction:column;height:100%;min-height:0;background:#fff;font:15px -apple-system,BlinkMacSystemFont,Inter,Roboto,sans-serif");
    const atas = buat("div", "", "display:flex;gap:10px;align-items:center;padding:6px 8px;background:#e8692c;color:#fff");
    atas.append(tombol("‹ Menu SPPN", "padding:8px 12px", kembali), buat("b", judul));
    halaman.append(atas);
    wadah.replaceChildren(halaman);
    if (!document.getElementById("fontInter")) { const l = document.createElement("link"); l.id = "fontInter"; l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"; document.head.append(l); }

    if (!data) {
      const kotak = buat("div", "", "padding:16px;max-width:420px;width:100%;margin:0 auto;box-sizing:border-box");
      const kode = buat("input", "", isian); kode.type = "password"; kode.placeholder = "Kode data peserta"; kode.autocomplete = "off";
      const pesan = buat("p", "", "color:#b91c1c;font-weight:700");
      const buka = tombol("🔓 Buka data", "width:100%;margin-top:10px", async () => {
        if (!kode.value.trim()) return;
        buka.disabled = true; pesan.textContent = "⏳ Membuka…";
        try { data = await dekripsi(kode.value); layar(wadah, jenis, kembali); }
        catch (e) { buka.disabled = false; pesan.textContent = e.name === "OperationError" ? "Kode salah." : "Data belum tersimpan di HP ini. Hubungkan internet lalu coba lagi."; }
      });
      kode.onkeydown = (e) => { if (e.key === "Enter") buka.click(); };
      kotak.append(buat("p", "Masukkan kode data peserta (khusus Administrator)."), kode, buka, pesan);
      halaman.append(kotak);
      return;
    }

    const lembar = data[jenis];
    let pilih = -1; // -1 = semua sheet
    let susunan = susun();
    const F = {}; // nilai filter
    const alat = buat("div", "", "padding:8px;display:flex;flex-direction:column;gap:6px;max-height:55%;overflow:auto;flex:none;border-bottom:1px solid #eee");
    const barisCari = buat("div", "", "display:flex;gap:6px");
    const di = buat("select", "", isian + ";width:auto;flex:none;font-size:15px;padding:8px");
    [["", "Semua"], ["nama", "Nama"], ["kelompok", "Kelompok"], ["kamar", "Kamar"], ["akomodasi", "Akomodasi"], ["lokal", "Lokal"], ["kota", "Kota"], ["hp", "No. HP"], ["distrik", "Distrik"]].forEach(([v, t]) => di.add(new Option(t, v)));
    const cari = buat("input", "", isian + ";min-width:0"); cari.type = "search"; cari.placeholder = "🔍 Cari…";
    const panel = buat("div", "", "display:none;flex-direction:column;gap:6px");
    const atur = tombol("⚙︎ Filter", "flex:none;border-width:1px;font-size:14px;padding:8px 10px", () => { panel.style.display = panel.style.display === "none" ? "flex" : "none"; });
    barisCari.append(di, cari, atur);
    const tab = buat("div", "", "display:flex;gap:6px;overflow-x:auto;flex:none");
    const jumlah = buat("div", "", "font-weight:700");
    const gulir = buat("div", "", "flex:1;min-height:0;overflow:auto;background:#fff");

    const lipat = (judul) => { const d = buat("details", "", "border:2px solid #e8b04a;border-radius:12px;padding:6px 10px;background:#fff;flex:none"); d.append(buat("summary", judul, "cursor:pointer;font-weight:700;padding:4px 0")); return d; };
    const kisi = () => buat("div", "", "display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;padding:6px 0");
    const berlabel = (teks, el) => { const l = buat("label", "", "display:block;min-width:0;font-size:13px;font-weight:700"); l.append(buat("span", teks), el); return l; };
    const kecil = isian + ";font-size:15px;padding:8px";

    // ----- filter -----
    const kotakFilter = lipat("⚙️ Filter"), isiFilter = buat("div");
    kotakFilter.append(isiFilter);
    function gambarFilter() {
      const g = kisi();
      const semua = lembar.flatMap((s) => s.baris.map((r) => susunan.peta.get(r)));
      [["kota", "Kota"], ["jk", "Jenis kelamin"], ["jurusan", "Jurusan"], ["kampus", "Nama kampus"]].forEach(([k, t]) => {
        const s = buat("select", "", kecil), unik = new Map();
        semua.forEach((o) => { if (o[k] && o[k] !== "-") unik.set(rapi(o[k]), o[k]); });
        s.add(new Option(unik.size ? "Semua" : "(data tidak ada)", ""));
        [...unik].sort((a, b) => a[0].localeCompare(b[0])).forEach(([v, n]) => s.add(new Option(n, v)));
        s.disabled = !unik.size; s.value = F[k] || "";
        s.onchange = () => { F[k] = s.value; gambar(); };
        g.append(berlabel(t, s));
      });
      [["umur", "Usia", "usiaDari", "usiaSampai"], ["masuk", "Tahun masuk kampus", "thnDari", "thnSampai"]].forEach(([k, t, dari, sampai]) => {
        const ada = semua.some((o) => o[k]), baris = buat("div", "", "display:flex;gap:6px;align-items:center");
        [[dari, "dari"], [sampai, "sampai"]].forEach(([f, ph]) => {
          const i = buat("input", "", kecil + ";min-width:0"); i.type = "number"; i.inputMode = "numeric"; i.placeholder = ada ? ph : "tidak ada"; i.disabled = !ada; i.value = F[f] || "";
          i.setAttribute("aria-label", t + " " + ph);
          i.oninput = () => { F[f] = i.value; gambar(); };
          baris.append(i);
        });
        g.append(berlabel(t, baris));
      });
      isiFilter.replaceChildren(g, tombol("↺ Hapus semua filter", "", () => { Object.keys(F).forEach((k) => delete F[k]); cari.value = ""; di.value = ""; gambarFilter(); gambar(); }));
    }

    // ----- pengaturan pesan WhatsApp -----
    const kotakPesan = lipat("✍️ Pesan WhatsApp (nama Anda & isi pesan)");
    {
      const s = setelan(), g = kisi();
      const nm = buat("input", "", kecil); nm.value = s.pengirim;
      const asal = buat("input", "", kecil); asal.value = s.asal; asal.placeholder = "mis. Lokal Surabaya";
      const pola = buat("textarea", "", kecil + ";min-height:180px"); pola.value = s.pola;
      const simpanSet = () => taruhJson(KUNCI_PESAN + ":" + currentUser, { pengirim: nm.value.trim(), asal: asal.value.trim(), pola: pola.value });
      nm.oninput = asal.oninput = pola.oninput = simpanSet;
      g.append(berlabel("Nama Anda", nm), berlabel("Anda dari", asal));
      kotakPesan.append(g, berlabel("Isi pesan (kata dalam {kurung} diisi otomatis)", pola), tombol("↺ Pakai pesan bawaan", "margin:6px 0", () => { pola.value = POLA; simpanSet(); }));
    }

    // ----- cocokkan kolom (kalau judul kolom tidak dikenali otomatis) -----
    const kotakKolom = lipat("🧩 Cocokkan kolom data");
    lembar.forEach((s) => {
      const p = petaKolom(s), g = kisi();
      BIDANG.forEach(([k, label]) => {
        const sel = buat("select", "", kecil);
        sel.add(new Option("— tidak ada —", "-1"));
        s.kolom.forEach((j, i) => sel.add(new Option(j.replace(/\n/g, " "), String(i))));
        sel.value = String(p[k]);
        sel.onchange = () => {
          const m = simpananJson(KUNCI_KOLOM); m[s.nama] = m[s.nama] || {};
          m[s.nama][k] = sel.value === "-1" ? "" : rapi(s.kolom[sel.value]);
          taruhJson(KUNCI_KOLOM, m); susunan = susun(); gambarFilter(); gambar();
        };
        g.append(berlabel(label, sel));
      });
      kotakKolom.append(buat("b", s.nama), g);
    });

    const excel = lipat("⬆️ Perbarui data dari Excel");
    {
      const f = buat("input"), ket = buat("p", "Pilih file rekap (.xlsx). Yang dibaca tab \"Anggota\"."); f.type = "file"; f.accept = ".xlsx";
      f.onchange = async () => {
        if (!f.files[0]) return;
        ket.textContent = "⏳ Memproses…";
        try {
          const b = await dariExcel(f.files[0]);
          const a = buat("a", "⬇️ Unduh data-peserta.enc (untuk semua HP)", "display:block;padding:8px 0;font-weight:700");
          a.href = URL.createObjectURL(new Blob([b])); a.download = "data-peserta.enc";
          ket.textContent = "✅ " + data.daftar[0].baris.length + " peserta tersimpan di HP ini. ";
          ket.append(a, tombol("Tampilkan data baru", "", () => layar(wadah, jenis, kembali)));
        } catch (e) { ket.textContent = "Gagal: " + e.message; }
      };
      excel.append(f, ket);
    }
    panel.append(kotakFilter, kotakPesan, kotakKolom);
    if (jenis !== "bus") panel.append(excel);
    alat.append(barisCari);
    if (lembar.length > 1) alat.append(tab);
    alat.append(panel);
    jumlah.style.cssText = "padding:4px 12px;flex:none;font-size:12px;color:#777";
    halaman.append(alat, jumlah, gulir);

    function cocokkan(r) {
      const o = susunan.peta.get(r), q = rapi(cari.value);
      if (q) {
        const f = di.value, digit = q.replace(/\D/g, "");
        const nomor = /^[\d +\-().]+$/.test(q) && digit.length >= 3;
        const hp = () => nomor && (f ? [o.hp] : r.filter((v) => pecahNomor(v).length)).some((v) => pecahNomor(v).some((n) => nomorWa(n).includes(nomorWa(digit) || digit.replace(/^0/, "62")) || n.replace(/\D/g, "").includes(digit)));
        if (f === "hp") { if (!hp()) return false; }
        else {
          const teks = f ? rapi(o[f]) : o.teks || (o.teks = rapi(r.concat(BIDANG.map(([k]) => o[k])).join(" ")));
          if (!q.split(" ").every((k) => teks.includes(k)) && !(f === "" && hp())) return false;
        }
      }
      for (const k of ["kota", "jk", "jurusan", "kampus"]) if (F[k] && rapi(o[k]) !== F[k]) return false;
      const rentang = (v, a, b) => (!a && !b) || (v > 0 && (!a || v >= +a) && (!b || v <= +b));
      return rentang(o.umur, F.usiaDari, F.usiaSampai) && rentang(o.masuk, F.thnDari, F.thnSampai);
    }

    // Semua kolom yang berisi nomor HP (termasuk nomor orang tua/darurat) mendapat tombol.
    const kolomNomor = (s) => s.kolom.map((k, i) => (/(\bhp\b|telp|telepon|whats ?app|\bwa\b|handphone|kontak)/i.test(k) || i === petaKolom(s).hp ? i : -1)).filter((i) => i >= 0);

    // book322: nama (usia, lokal)
    const ketOrang = (n) => {
      const x = susunan.semua.find((p) => kunciNama(p.nama) === kunciNama(n)) || {};
      const k = [x.umur, x.lokal || x.kota].filter(Boolean).join(", ");
      return k ? n + " (" + k + ")" : n;
    };

    function rincian(s, r) {
      const o = susunan.peta.get(r), hp = kolomNomor(s);
      const tutup = buat("div", "", "position:fixed;inset:0;overflow:auto;background:#fff;color:#1c2352;padding:16px;z-index:100001;font:15px -apple-system,BlinkMacSystemFont,Inter,Roboto,sans-serif");
      tutup.append(tombol("✕ Tutup", "", () => tutup.remove()), buat("h2", o.nama), buat("p", s.nama));
      const teman = (susunan.kelompok.get(rapi(o.kelompok)) || []).filter((n) => kunciNama(n) !== kunciNama(o.nama));
      if (teman.length) tutup.append(buat("p", "👥 Anggota " + o.kelompok + ": " + teman.map(ketOrang).join(", ")));
      const sekamar = (susunan.kamar.get(susunan.kodeKamar(o.kamar)) || []).filter((n) => kunciNama(n) !== kunciNama(o.nama));
      tutup.append(buat("p", !o.kamar ? "🛏️ Kamar: belum ada data" : "🛏️ Anggota kamar " + o.kamar + " (" + (sekamar.length + 1) + " orang): " + (sekamar.map(ketOrang).join(", ") || "belum ada teman sekamar")));
      [["lokal", "Lokal"], ["kota", "Distrik/Kota"], ["distrik", "Distrik"]].forEach(([f, t]) => {
        const set = susunan.hitung[f].get(rapi(o[f]));
        if (set) tutup.append(buat("p", "📍 " + t + " " + o[f] + ": " + set.size + " peserta terdaftar", "font-weight:700"));
      });
      // Nomor dari sheet lain (kalau sheet ini tidak punya kolom HP).
      if (o.hp && !hp.some((i) => String(r[i] || "").includes(o.hp))) tutup.append(buat("b", o.hp), tombolHubungi(o.hp, o, susunan.kelompok, true));
      s.kolom.forEach((k, i) => {
        const p = buat("div", "", "border-bottom:1px solid #e8b04a;padding:8px 0;white-space:pre-wrap");
        p.append(buat("small", k.replace(/\n/g, " "), "display:block;color:#666"), buat("b", r[i] || "-"));
        if (hp.includes(i)) p.append(tombolHubungi(r[i], o, susunan.kelompok, !ORANG_LAIN.test(rapi(k))));
        tutup.append(p);
      });
      wadah.append(tutup);
    }

    let batas = 60, tunda = 0;
    function gambar(lanjut) {
      if (lanjut !== true) { batas = 60; gulir.scrollTop = 0; }
      let total = 0, tampil = 0;
      const isi = document.createDocumentFragment();
      lembar.forEach((s, n) => {
        if (pilih >= 0 && pilih !== n) return;
        const cocok = s.baris.filter(cocokkan);
        if (!cocok.length) return;
        total += cocok.length;
        if (lembar.length > 1 && tampil < batas) isi.append(buat("div", s.nama + " (" + cocok.length + ")", "padding:8px 12px;font-weight:700;background:#fff3e0"));
        cocok.slice(0, Math.max(0, batas - tampil)).forEach((r) => {
          tampil++;
          const o = susunan.peta.get(r);
          const baris = buat("div", "", "display:flex;align-items:center;gap:8px;padding:7px 12px;border-bottom:1px solid #eee;cursor:pointer");
          const teks = buat("div", "", "flex:1;min-width:0");
          const sel = (v) => (v && v !== "-" ? v : "");
          const gabungan = (arr) => arr.filter(Boolean).join(" · ");
          const tempat = gabungan([["Lokal", o.lokal], ["Distrik/Kota", o.kota], ["Distrik", o.distrik]].map(([t, v]) => (sel(v) ? t + " " + v : "")));
          teks.append(buat("div", o.nama, "font-weight:600;font-size:14px"));
          [tempat,
            gabungan([o.umur ? o.umur + " th" : "Umur -", sel(o.status) || "Status -"]),
            gabungan(["Kelompok " + (sel(o.kelompok) || "-"), "Kamar " + (o.kamar || "-")]),
            "HP " + (sel(o.hp) || "-"),
          ].forEach((t) => { if (t) teks.append(buat("div", t, "font-size:12px;color:#666;overflow-wrap:anywhere")); });
          baris.append(teks);
          const n1 = pecahNomor(o.hp)[0];
          if (n1) {
            const wa = tombolHubungi(n1, o, susunan.kelompok, true).firstChild;
            wa.textContent = "WA"; wa.setAttribute("aria-label", "WhatsApp " + o.nama);
            baris.append(wa);
          }
          const info = buat("button", "i", "flex:none;width:30px;height:30px;border-radius:50%;border:1.5px solid #1c2352;background:#fff;color:#1c2352;font:italic 700 16px Georgia,serif;cursor:pointer");
          info.type = "button"; info.setAttribute("aria-label", "Info " + o.nama);
          baris.append(info);
          baris.onclick = () => rincian(s, r);
          isi.append(baris);
        });
      });
      if (total > tampil) isi.append(tombol("Tampilkan lebih banyak (" + (total - tampil) + ")", "display:block;margin:10px auto", () => { const y = gulir.scrollTop; batas += 100; gambar(true); gulir.scrollTop = y; }));
      gulir.replaceChildren(isi);
      jumlah.textContent = total + " orang · ketuk ⓘ untuk info lengkap";
    }
    function gambarTab() {
      tab.replaceChildren();
      ["Semua"].concat(lembar.map((s) => s.nama)).forEach((nama, i) => tab.append(tombol(nama, "flex:none;" + (pilih === i - 1 ? "background:#e8692c;color:#fff" : ""), () => { pilih = i - 1; gambarTab(); gambar(); })));
    }
    cari.oninput = () => { clearTimeout(tunda); tunda = setTimeout(gambar, 150); };
    di.onchange = () => gambar();
    gambarFilter(); gambarTab(); gambar();
  }

  // book352: data diisi dari satu rekap (dibuka js/sppn-daftar.js), dan pesan WA lama dipakai juga di sana.
  const isi = (d) => { data = d; pemilik = currentUser; tersusun = null; };
  let tersusun = null;
  function pesanUntuk(nama) {
    if (!data) return null;
    tersusun = tersusun || susun();
    const o = tersusun.semua.find((x) => kunciNama(x.nama) === kunciNama(nama));
    return o ? pesan(o, tersusun.kelompok) : null;
  }

  return { layar, hapus, isi, pesanUntuk };
})();
