// book315 -- Daftar pendaftaran & Peserta bis Surabaya (Menu SPPN, khusus Administrator).
// book316 -- tombol WhatsApp/telepon, pesan otomatis, pencarian per kolom, filter.
// Data ada di sppn/data-peserta.enc (terenkripsi AES-256-GCM). Tidak ada nama/nomor HP dalam bentuk terbaca di file aplikasi.
window.SppnPeserta = (function () {
  const FILE = "sppn/data-peserta.enc";
  let data = null, pemilik = "";
  const buat = (tag, teks, gaya) => { const e = document.createElement(tag); if (teks) e.textContent = teks; if (gaya) e.style.cssText = gaya; return e; };
  const tombol = (teks, gaya, aksi) => { const b = buat("button", teks, "font:700 16px system-ui,sans-serif;border:2px solid #e8692c;border-radius:12px;padding:10px 12px;background:#fff;color:#1c2352;cursor:pointer;" + (gaya || "")); b.type = "button"; b.onclick = aksi; return b; };
  const isian = "width:100%;box-sizing:border-box;font:18px system-ui,sans-serif;padding:12px;border:2px solid #e8692c;border-radius:12px;background:#fff;color:#1c2352";

  async function dekripsi(kode) {
    const r = await fetch(FILE);
    if (!r.ok) throw new Error("file");
    const b = new Uint8Array(await r.arrayBuffer());
    const bahan = await crypto.subtle.importKey("raw", new TextEncoder().encode(kode.toUpperCase().replace(/[^A-Z0-9]/g, "")), "PBKDF2", false, ["deriveKey"]);
    const kunci = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: b.slice(0, 16), iterations: 600000 }, bahan, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(16, 28) }, kunci, b.slice(28))));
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
    ["akomodasi", "Akomodasi", [/akomodasi|penginapan/, /kamar/]],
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
    semua.forEach((o) => gabung(o.nama, o));
    rekap.forEach(([nama, akomodasi, kelompok, jk, lokal]) => gabung(nama, { akomodasi, kelompok, lokal, jk: jk === "B" ? "Laki-laki" : jk === "S" ? "Perempuan" : "" }));
    semua.forEach((o) => {
      const g = indeks.get(kunciNama(o.nama)) || {};
      BIDANG.forEach(([k]) => { if (!o[k] && g[k]) o[k] = g[k]; });
      const baru = hpRekap.get(kunciNama(o.nama));
      if (baru) o.hp = baru; // nomor dari Excel rekap terbaru lebih diutamakan
      o.umur = parseInt(o.usia, 10) || umurDari(o.lahir);
      o.masuk = tahunDari(o.tahun);
    });
    const kelompok = new Map();
    indeks.forEach((g) => { if (g.kelompok) { const k = rapi(g.kelompok); if (!kelompok.has(k)) kelompok.set(k, []); kelompok.get(k).push(g.nama); } });
    return { peta, semua, kelompok };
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
    const gaya = "display:inline-block;padding:8px 12px;border-radius:20px;color:#fff;font:700 14px system-ui,sans-serif;text-decoration:none;white-space:nowrap;";
    const semua = pecahNomor(nilai);
    semua.forEach((n) => {
      const ekor = semua.length > 1 ? " " + n.slice(-4) : "";
      const wa = buat("a", "💬 WhatsApp" + ekor, gaya + "background:#128c4a");
      wa.target = "_blank"; wa.rel = "noopener noreferrer";
      const isiLink = () => { wa.href = "https://wa.me/" + nomorWa(n) + "?text=" + encodeURIComponent(pribadi ? pesan(o, kelompok) : "Selamat siang."); };
      isiLink();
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
    const halaman = buat("div", "", "display:flex;flex-direction:column;height:100%;min-height:0;font:15px system-ui,sans-serif");
    const atas = buat("div", "", "display:flex;gap:10px;align-items:center;padding:6px 8px;background:#e8692c;color:#fff");
    atas.append(tombol("‹ Menu SPPN", "padding:8px 12px", kembali), buat("b", judul));
    halaman.append(atas);
    wadah.replaceChildren(halaman);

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
    const alat = buat("div", "", "padding:8px;display:flex;flex-direction:column;gap:6px;max-height:55%;overflow:auto;flex:none");
    const barisCari = buat("div", "", "display:flex;gap:6px");
    const di = buat("select", "", isian + ";width:auto;flex:none;font-size:15px;padding:8px");
    [["", "Semua"], ["nama", "Nama"], ["kelompok", "Kelompok"], ["akomodasi", "Akomodasi"], ["lokal", "Lokal"], ["kota", "Kota"], ["hp", "No. HP"], ["distrik", "Distrik"]].forEach(([v, t]) => di.add(new Option(t, v)));
    const cari = buat("input", "", isian + ";min-width:0"); cari.type = "search"; cari.placeholder = "🔍 Cari…";
    barisCari.append(di, cari);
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

    alat.append(barisCari);
    if (lembar.length > 1) alat.append(tab);
    alat.append(kotakFilter, kotakPesan, kotakKolom);
    jumlah.style.cssText += ";padding:0 8px 6px;flex:none";
    halaman.append(alat, jumlah, gulir);

    function cocokkan(r) {
      const o = susunan.peta.get(r), q = rapi(cari.value);
      if (q) {
        const f = di.value, digit = q.replace(/\D/g, "");
        const nomor = /^[\d +\-().]+$/.test(q) && digit.length >= 3;
        const hp = () => nomor && (f ? [o.hp] : r.filter((v) => pecahNomor(v).length)).some((v) => pecahNomor(v).some((n) => nomorWa(n).includes(nomorWa(digit) || digit.replace(/^0/, "62")) || n.replace(/\D/g, "").includes(digit)));
        if (f === "hp") { if (!hp()) return false; }
        else {
          const teks = rapi(f ? o[f] : r.concat(BIDANG.map(([k]) => o[k])).join(" "));
          if (!q.split(" ").every((k) => teks.includes(k)) && !(f === "" && hp())) return false;
        }
      }
      for (const k of ["kota", "jk", "jurusan", "kampus"]) if (F[k] && rapi(o[k]) !== F[k]) return false;
      const rentang = (v, a, b) => (!a && !b) || (v > 0 && (!a || v >= +a) && (!b || v <= +b));
      return rentang(o.umur, F.usiaDari, F.usiaSampai) && rentang(o.masuk, F.thnDari, F.thnSampai);
    }

    // Semua kolom yang berisi nomor HP (termasuk nomor orang tua/darurat) mendapat tombol.
    const kolomNomor = (s) => s.kolom.map((k, i) => (/(\bhp\b|telp|telepon|whats ?app|\bwa\b|handphone|kontak)/i.test(k) || i === petaKolom(s).hp ? i : -1)).filter((i) => i >= 0);

    function rincian(s, r) {
      const o = susunan.peta.get(r), hp = kolomNomor(s);
      const tutup = buat("div", "", "position:absolute;inset:0;overflow:auto;background:#fdf6dc;padding:16px;z-index:5");
      tutup.append(tombol("✕ Tutup", "", () => tutup.remove()), buat("h2", o.nama), buat("p", s.nama));
      const teman = (susunan.kelompok.get(rapi(o.kelompok)) || []).filter((n) => kunciNama(n) !== kunciNama(o.nama));
      if (teman.length) tutup.append(buat("p", "👥 Anggota " + o.kelompok + ": " + teman.join(", ")));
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

    function gambar() {
      let total = 0;
      gulir.replaceChildren();
      lembar.forEach((s, n) => {
        if (pilih >= 0 && pilih !== n) return;
        const cocok = s.baris.filter(cocokkan);
        if (!cocok.length) return;
        total += cocok.length;
        if (lembar.length > 1) gulir.append(buat("h3", s.nama + " (" + cocok.length + ")", "margin:12px 8px 6px;position:sticky;left:8px"));
        const tabel = buat("table", "", "border-collapse:collapse;white-space:nowrap"), kepala = tabel.createTHead().insertRow(), badan = tabel.createTBody();
        const sel = "border:1px solid #ddd;padding:8px;text-align:left;max-width:260px;overflow:hidden;text-overflow:ellipsis;";
        const iNama = petaKolom(s).nama, hp = kolomNomor(s);
        const urut = [iNama].concat(s.kolom.map((k, i) => i).filter((i) => i !== iNama));
        const lekat = (i) => (i === iNama ? "position:sticky;left:0;background:#fff8e1;font-weight:700;min-width:150px;max-width:190px;white-space:normal;" : "");
        urut.forEach((i) => kepala.append(buat("th", s.kolom[i], sel + "white-space:pre-line;vertical-align:top;background:#ffe0b2;" + lekat(i))));
        cocok.forEach((r) => {
          const tr = badan.insertRow(), o = susunan.peta.get(r); tr.style.cursor = "pointer"; tr.onclick = () => rincian(s, r);
          urut.forEach((i) => {
            const td = buat("td", r[i], sel + lekat(i));
            if (hp.includes(i) && i !== petaKolom(s).hp) td.append(tombolHubungi(r[i], o, susunan.kelompok, !ORANG_LAIN.test(rapi(s.kolom[i]))));
            if (i === iNama && o.hp) td.append(tombolHubungi(o.hp, o, susunan.kelompok, true));
            tr.append(td);
          });
        });
        gulir.append(tabel);
      });
      jumlah.textContent = total + " orang · ketuk baris untuk lihat lengkap";
    }
    function gambarTab() {
      tab.replaceChildren();
      ["Semua"].concat(lembar.map((s) => s.nama)).forEach((nama, i) => tab.append(tombol(nama, "flex:none;" + (pilih === i - 1 ? "background:#e8692c;color:#fff" : ""), () => { pilih = i - 1; gambarTab(); gambar(); })));
    }
    cari.oninput = di.onchange = gambar;
    gambarFilter(); gambarTab(); gambar();
  }

  return { layar, hapus };
})();
