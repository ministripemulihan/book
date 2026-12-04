// =====================================================================
// js/collection-bvp.js  (BARU book227) -- SIMPAN KUMPULAN AYAT KE FILE .bvp & IMPOR LAGI.
//   .bvp = "Book Versi Pemulihan". File TEKS UTF-8 biasa: bisa dibuka & dibaca di Notepad.
//
// Isi file (dari atas ke bawah):
//   1) KEPALA yang bisa dibaca: format, waktu ekspor, pengguna, MODE pemakaian (file offline / localhost / jaringan lokal / web),
//      NAMA KOMPUTER (diketik operator sekali, diingat), IP KOMPUTER (perkiraan browser), alamat aplikasi, perangkat/browser.
//   2) DAFTAR ISI yang bisa dibaca (nomor, jenis, ayat + teksnya) -- hanya untuk dibaca manusia, TIDAK dipakai saat impor.
//   3) BLOK DATA (di antara BVP-DATA-BEGIN dan BVP-DATA-END, JSON) -- inilah yang dibaca saat impor. Jangan diubah di Notepad.
//   4) Checksum: kalau blok data diubah/terpotong, impor memberi PERINGATAN (tetap boleh dilanjutkan bila JSON-nya masih utuh).
//
// IMPOR: pilih file (atau tempel isinya) -> tiap kumpulan ditampilkan dengan NAMA LAMA sebagai usulan. Boleh dipakai apa adanya kalau belum ada
//   kumpulan bernama sama; kalau SUDAH ADA, operator WAJIB menulis nama baru (tombol simpan terkunci sampai nama unik) -- kumpulan lama tidak pernah
//   tertimpa. Setelah disimpan, isi dibaca ulang dari penyimpanan & dibandingkan item per item ("tersimpan semua") lalu dilaporkan.
//
// BATASAN yang jujur (browser, bukan bug):
//   * NAMA KOMPUTER asli TIDAK bisa dibaca web/aplikasi file -- jadi diisi operator sekali (diingat di perangkat ini).
//   * IP: dari alamat yang dipakai membuka aplikasi bila berupa IP (mis. http://192.168.1.5:8000) dan dari WebRTC (sering disamarkan browser -> kosong).
//   * Item berupa FILE/GAMBAR/PDF/video lokal (Media Tersimpan) hanya membawa rujukannya, bukan file aslinya.
//
// Dipakai oleh: panel Kumpulan Ayat mode 1 layar/HP (js/app.js) & tab Kumpulan Ayat Studio 2 layar (js/presentation-studio.js).
// Bergantung pada fungsi global js/collections.js: loadCollections, saveCollections, _genCollectionId, _migrateCollection, _pushCollectionRemote.
// =====================================================================
(function () {
  "use strict";
  if (window.BVP) return;

  const FORMAT = "BVP/1";
  const EXT = ".bvp";
  const NAME_KEY = "bvp_computer_name_v1";
  const MAX_BYTES = 30 * 1024 * 1024;
  const BEGIN = "BVP-DATA-BEGIN", END = "BVP-DATA-END";
  const MEDIA_TYPES = { media: "file/gambar/PDF", localvideo: "video dari komputer" };

  const curUser = () => (typeof currentUser !== "undefined" ? currentUser : null);
  const pad = (n) => String(n).padStart(2, "0");
  function stamp(d) {
    const off = -d.getTimezoneOffset(), sign = off >= 0 ? "+" : "-", a = Math.abs(off);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()) + " (UTC" + sign + pad(Math.floor(a / 60)) + ":" + pad(a % 60) + ")";
  }
  function fnv(str) { // FNV-1a 32 bit -> hex (pemeriksa utuh/tidaknya blok data, bukan keamanan)
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ("00000000" + h.toString(16)).slice(-8);
  }
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const normName = (s) => String(s == null ? "" : s).trim().toLowerCase();

  // ------------------------------------------------------------------ info perangkat
  function getComputerName() { try { return localStorage.getItem(NAME_KEY) || ""; } catch (e) { return ""; } }
  function setComputerName(v) { try { localStorage.setItem(NAME_KEY, String(v || "").trim()); } catch (e) { /* abaikan */ } }
  function getAppMode() {
    const p = location.protocol, h = location.hostname;
    if (p === "file:") return { kind: "file", label: "File offline (aplikasi dibuka langsung dari file / file://)" };
    if (/^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/i.test(h)) return { kind: "local", label: "Komputer sendiri (localhost) -- kemungkinan versi offline/lokal" };
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return { kind: "lan", label: "Jaringan lokal (server di komputer lain / LAN)" };
    return { kind: "web", label: "Web (" + location.host + ")" };
  }
  function platformInfo() {
    const ua = (typeof navigator !== "undefined" && navigator.userAgent) || "";
    let os = "Tidak diketahui";
    if (/Windows/i.test(ua)) os = "Windows"; else if (/Android/i.test(ua)) os = "Android"; else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS"; else if (/Mac OS X|Macintosh/i.test(ua)) os = "macOS"; else if (/Linux|X11/i.test(ua)) os = "Linux";
    let br = "browser";
    const m = /(Edg|OPR|Chrome|Firefox|Version)\/(\d+)/.exec(ua);
    if (m) br = ({ Edg: "Edge", OPR: "Opera", Chrome: "Chrome", Firefox: "Firefox", Version: "Safari" })[m[1]] + " " + m[2];
    return os + " · " + br;
  }
  // Perkiraan IP lokal lewat WebRTC (banyak browser menyamarkannya jadi "xxxx.local" -> hasil kosong). Selesai paling lama ~1,5 dtk.
  function detectLocalIps(timeoutMs) {
    return new Promise((resolve) => {
      const found = new Set(); let pc = null, done = false;
      const fin = () => { if (done) return; done = true; try { pc && pc.close(); } catch (e) { /* abaikan */ } resolve(Array.from(found)); };
      try { pc = new RTCPeerConnection({ iceServers: [] }); } catch (e) { resolve([]); return; }
      try {
        pc.createDataChannel("bvp");
        pc.onicecandidate = (ev) => {
          if (!ev.candidate) { fin(); return; }
          const m = /(\d{1,3}(?:\.\d{1,3}){3})/.exec(ev.candidate.candidate || "");
          if (m && !/^(0\.|169\.254\.)/.test(m[1])) found.add(m[1]);
        };
        pc.createOffer().then((o) => pc.setLocalDescription(o)).catch(fin);
      } catch (e) { fin(); return; }
      setTimeout(fin, timeoutMs || 1500);
    });
  }
  async function collectDeviceInfo() {
    const ips = new Set();
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(location.hostname) && !/^127\./.test(location.hostname)) ips.add(location.hostname);
    (await detectLocalIps(1500)).forEach((ip) => ips.add(ip));
    return { computerName: getComputerName(), mode: getAppMode(), ips: Array.from(ips), platform: platformInfo(), address: location.protocol === "file:" ? "file://" + decodeURIComponent(location.pathname) : location.origin + location.pathname };
  }

  // ------------------------------------------------------------------ teks yang bisa dibaca (daftar isi)
  function clip(s, n) { s = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function verseLine(id) {
    const v = typeof verseById !== "undefined" ? verseById[id] : null;
    return v ? v.bookName + " " + v.chapter + ":" + v.verse + " — " + clip(v.text, 110) : "Ayat (id " + id + ")";
  }
  function describeItem(it) {
    const t = it && it.type;
    if (t === "verse") {
      const ids = it.verseIds && it.verseIds.length > 1 ? it.verseIds : [it.verseId];
      return "Ayat      " + ids.map(verseLine).join(" | ") + (it.langs && it.langs.length > 1 ? "  [multi-bahasa: " + it.langs.join(",") + "]" : "");
    }
    if (t === "text") return "Teks      " + clip(it.text, 120);
    if (t === "announcement") return "Pengumuman " + (it.title ? it.title + " — " : "") + clip(it.text, 110);
    if (t === "kidung") return "Kidung    No. " + (it.kidungNo != null ? it.kidungNo : "?") + (it.buku ? " (" + it.buku + ")" : "") + (it.title ? " — " + it.title : "") + (Array.isArray(it.bait) ? "  [" + it.bait.length + " bait]" : "");
    if (t === "youtube_link") return "YouTube   " + (it.title || "") + (it.sourceUrl ? "  " + it.sourceUrl : "");
    if (t === "canva") return "Canva     " + (it.title || "");
    if (t === "soundcloud") return "SoundCloud " + (it.title || "") + (it.trackUrl ? "  " + it.trackUrl : "");
    if (t === "mp3") return "MP3       " + (it.title || it.name || it.url || "");
    if (t === "localvideo") return "Video lokal " + (it.title || it.fileName || "") + "  (file asli TIDAK ikut)";
    if (t === "media") return "File/gambar " + (it.title || it.fileName || it.name || "") + "  (file asli TIDAK ikut)";
    if (t === "modescreen") return "Layar     " + (it.kind || "") + " — " + (it.title || "") + (it.subtitle ? " / " + it.subtitle : "");
    if (t === "map") return "Peta      " + (it.mapName || "");
    return "Lainnya   (" + (t || "tanpa jenis") + ")";
  }
  function countSpecial(items) {
    const c = {}; (items || []).forEach((it) => { if (it && MEDIA_TYPES[it.type]) c[it.type] = (c[it.type] || 0) + 1; });
    return c;
  }

  // ------------------------------------------------------------------ buat / baca isi file
  // entries = [{ id, col }] ; info = hasil collectDeviceInfo() (boleh sebagian)
  function buildText(username, entries, info) {
    info = info || {};
    const now = new Date();
    const cleaned = entries.map((e) => { const c = clone(e.col); delete c.verseIds; return c; });
    const data = {
      format: FORMAT, exportedAt: now.toISOString(),
      meta: { pengguna: username || "", namaKomputer: info.computerName || "", ipKomputer: info.ips || [], mode: info.mode ? info.mode.kind : "", alamatAplikasi: info.address || "", perangkat: info.platform || "" },
      collections: cleaned,
    };
    const json = JSON.stringify(data, null, 1);
    const L = [];
    L.push("BVP — Book Versi Pemulihan");
    L.push("==========================");
    L.push("File ini adalah teks biasa (UTF-8). Boleh dibuka di Notepad. Jangan ubah bagian DATA di bagian bawah.");
    L.push("");
    L.push("Format            : " + FORMAT);
    L.push("Diekspor          : " + stamp(now));
    L.push("Pengguna          : " + (username || "(tamu)"));
    L.push("Mode pemakaian    : " + (info.mode ? info.mode.label : "-"));
    L.push("Nama komputer     : " + (info.computerName || "(belum diisi)"));
    L.push("IP komputer       : " + (info.ips && info.ips.length ? info.ips.join(", ") : "(tidak terbaca oleh browser)"));
    L.push("Alamat aplikasi   : " + (info.address || "-"));
    L.push("Perangkat/browser : " + (info.platform || "-"));
    L.push("Jumlah kumpulan   : " + cleaned.length);
    L.push("");
    L.push("---------------- DAFTAR ISI (untuk dibaca; tidak dipakai saat impor) ----------------");
    cleaned.forEach((c, i) => {
      const items = c.items || [];
      L.push("");
      L.push("[" + (i + 1) + "] " + c.name + "  —  " + items.length + " item");
      items.forEach((it, k) => L.push("   " + (k + 1) + ". " + describeItem(it)));
    });
    L.push("");
    L.push("================ DATA — JANGAN DIUBAH (dipakai saat impor) ================");
    L.push(BEGIN);
    L.push(json);
    L.push(END);
    L.push("Checksum: " + fnv(json));
    return ("\uFEFF" + L.join("\n") + "\n").replace(/\n/g, "\r\n"); // BOM + CRLF di SEMUA baris (termasuk blok JSON): terbaca benar bahkan di Notepad lama; parse() menormalkan kembali
  }

  // -> { ok, error?, data?, modified?, header? }
  function parse(text) {
    if (typeof text !== "string" || !text.trim()) return { ok: false, error: "File kosong." };
    const t = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const a = t.indexOf("\n" + BEGIN + "\n"), b = t.indexOf("\n" + END);
    if (a < 0 || b < 0 || b < a) return { ok: false, error: "Ini bukan file .bvp yang utuh (penanda " + BEGIN + " / " + END + " tidak ditemukan -- mungkin terpotong saat disalin)." };
    const json = t.slice(a + BEGIN.length + 2, b);
    let data;
    try { data = JSON.parse(json); } catch (e) { return { ok: false, error: "Blok data rusak (tidak bisa dibaca): " + e.message + ". Biasanya karena bagian DATA terubah di Notepad atau file terpotong." }; }
    if (!data || typeof data.format !== "string" || !/^BVP\//.test(data.format)) return { ok: false, error: "Format file tidak dikenal." };
    if (parseInt(data.format.slice(4), 10) > 1) return { ok: false, error: "File ini dibuat oleh versi aplikasi yang lebih baru (" + data.format + "). Perbarui aplikasi dulu." };
    if (!Array.isArray(data.collections)) return { ok: false, error: "Tidak ada kumpulan di dalam file." };
    const cols = [];
    for (const c of data.collections) {
      if (!c || typeof c !== "object") continue;
      const items = Array.isArray(c.items) ? c.items.filter((it) => it && typeof it === "object" && typeof it.type === "string")
        : (Array.isArray(c.verseIds) ? c.verseIds.map((verseId) => ({ type: "verse", verseId })) : []);
      cols.push(Object.assign({}, c, { name: String(c.name == null ? "" : c.name).trim() || "Kumpulan tanpa nama", items }));
    }
    if (!cols.length) return { ok: false, error: "Tidak ada kumpulan yang bisa dibaca di dalam file." };
    data.collections = cols;
    const m = /\nChecksum: *([0-9a-f]{8})/i.exec(t.slice(b));
    const modified = !m || m[1].toLowerCase() !== fnv(json);
    return { ok: true, data, modified };
  }

  function download(filename, text) {
    const blob = new Blob([text], { type: "application/octet-stream" }); // bukan text/plain: supaya browser HP tidak menambah ".txt"
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename; a.style.display = "none";
    document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
  }
  function safeFileName(s) { return (String(s || "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "Kumpulan-Ayat"); }

  // ------------------------------------------------------------------ simpan impor (atomik) + verifikasi "tersimpan semua"
  // rows = [{ col, name }] -> { ok, error?, saved:[{id,name,items}], mismatches:[nama] }
  function applyImport(username, rows) {
    if (typeof loadCollections !== "function" || typeof saveCollections !== "function") return { ok: false, error: "Modul Kumpulan Ayat belum dimuat." };
    const collections = loadCollections(username);
    const taken = new Set(Object.keys(collections).map((k) => normName(collections[k].name)));
    const staged = [], now = new Date().toISOString();
    for (const r of rows) {
      const name = String(r.name || "").trim();
      if (!name) return { ok: false, error: "Ada kumpulan yang namanya kosong." };
      if (taken.has(normName(name))) return { ok: false, error: "Nama \"" + name + "\" sudah dipakai -- tulis nama baru." };
      taken.add(normName(name));
      const col = clone(r.col); delete col.verseIds;
      col.name = name; col.createdAt = now; col.updatedAt = now; col.importedFromBvp = true;
      _migrateCollection(col);
      staged.push({ id: _genCollectionId(), col, src: r.col });
    }
    staged.forEach((s) => { collections[s.id] = s.col; });
    try { saveCollections(username, collections); }
    catch (e) { return { ok: false, error: "Penyimpanan perangkat penuh atau ditolak (" + ((e && e.name) || "error") + "). Tidak ada yang disimpan -- kosongkan ruang lalu coba lagi." }; }
    const back = loadCollections(username), mismatches = [];
    staged.forEach((s) => {
      const got = back[s.id];
      if (!got || got.name !== s.col.name || JSON.stringify(got.items) !== JSON.stringify(s.col.items)) mismatches.push(s.col.name);
    });
    staged.forEach((s) => { try { _pushCollectionRemote(username, s.id, back[s.id] || s.col); } catch (e) { /* antrean sinkron mengurus */ } });
    return { ok: mismatches.length === 0, error: mismatches.length ? "Verifikasi gagal untuk: " + mismatches.join(", ") + " (isi yang tersimpan tidak sama dengan isi file)." : "", saved: staged.map((s) => ({ id: s.id, name: s.col.name, items: s.col.items.length })), mismatches };
  }

  // ------------------------------------------------------------------ UI
  function h(tag, attrs, kids) {
    const e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach((k) => { if (k === "text") e.textContent = attrs[k]; else if (k === "style") e.style.cssText = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach((c) => e.appendChild(c));
    return e;
  }
  function dialog(title) {
    const old = document.getElementById("bvpOverlay"); if (old) old.remove();
    const ov = h("div", { id: "bvpOverlay", class: "simple-dialog-overlay" });
    const box = h("div", { class: "simple-dialog-box", style: "max-width:560px" });
    box.appendChild(h("h3", { text: title }));
    ov.appendChild(box);
    const close = () => { ov.remove(); document.removeEventListener("keydown", esc, true); };
    function esc(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
    document.addEventListener("keydown", esc, true);
    ov.addEventListener("mousedown", (e) => { if (e.target === ov) close(); });
    document.body.appendChild(ov);
    return { box, close };
  }
  const btn = (text, cls, fn) => { const b = h("button", { type: "button", class: "chip-btn small " + (cls || ""), text }); if (fn) b.addEventListener("click", fn); return b; };
  const note = (text, style) => h("p", { class: "simple-dialog-hint", text, style: style || "" });

  // ---- EKSPOR
  async function openExport(opts) {
    opts = opts || {};
    const username = opts.username !== undefined ? opts.username : curUser();
    if (typeof loadCollections !== "function") { alert("Modul Kumpulan Ayat belum dimuat."); return; }
    const collections = loadCollections(username);
    const ids = Object.keys(collections).sort((a, b) => new Date(collections[b].updatedAt || collections[b].createdAt || 0) - new Date(collections[a].updatedAt || collections[a].createdAt || 0));
    if (!ids.length) { alert("Belum ada Kumpulan Ayat untuk disimpan ke file."); return; }
    const { box, close } = dialog("📤 Simpan Kumpulan Ayat ke File (" + EXT + ")");
    box.appendChild(note("File " + EXT + " (Book Versi Pemulihan) bisa dibuka di Notepad dan bisa diimpor lagi ke sini, ke komputer lain, atau ke HP."));
    const checks = [];
    const listWrap = h("div", { style: "max-height:32vh;overflow:auto;border:1px solid var(--rule);border-radius:8px;padding:6px 8px;margin-bottom:8px" });
    const pre = opts.presetId && collections[opts.presetId] ? opts.presetId : null;
    ids.forEach((id) => {
      const c = collections[id], cb = h("input", { type: "checkbox" }); cb.checked = pre ? id === pre : true;
      const lab = h("label", { style: "display:flex;gap:8px;align-items:center;padding:3px 0;cursor:pointer" }, [cb, h("span", { text: c.name + "  (" + (c.items || []).length + " item)" })]);
      listWrap.appendChild(lab); checks.push({ id, cb });
    });
    box.appendChild(listWrap);
    const selRow = h("div", { style: "display:flex;gap:6px;margin-bottom:8px" }, [
      btn("Pilih semua", "", () => { checks.forEach((x) => (x.cb.checked = true)); refresh(); }),
      btn("Kosongkan", "", () => { checks.forEach((x) => (x.cb.checked = false)); refresh(); }),
    ]);
    box.appendChild(selRow);

    const nameIn = h("input", { type: "text", value: getComputerName(), placeholder: "mis. KOMPUTER-GEREJA-1", style: "width:100%;box-sizing:border-box" });
    box.appendChild(h("label", { text: "Nama komputer / perangkat ini:", style: "display:block;font-weight:600;margin-top:4px" }));
    box.appendChild(nameIn);
    box.appendChild(note("Browser tidak diizinkan membaca nama komputer asli, jadi ketik sekali di sini (diingat di perangkat ini). Ikut dicatat di kepala file.", "margin-top:2px"));
    const infoEl = h("div", { class: "simple-dialog-hint", style: "white-space:pre-wrap", text: "Mode: " + getAppMode().label + "\nIP komputer: mencari…" });
    box.appendChild(infoEl);
    let device = null;
    collectDeviceInfo().then((d) => { device = d; infoEl.textContent = "Mode: " + d.mode.label + "\nIP komputer: " + (d.ips.length ? d.ips.join(", ") : "tidak terbaca oleh browser (disamarkan) — kosong di file") + "\nPerangkat: " + d.platform; });

    const fileIn = h("input", { type: "text", style: "width:100%;box-sizing:border-box" });
    box.appendChild(h("label", { text: "Nama file (tanpa " + EXT + "):", style: "display:block;font-weight:600;margin-top:6px" }));
    box.appendChild(fileIn);
    function suggest() {
      const sel = checks.filter((x) => x.cb.checked);
      const d = new Date(), ymd = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
      return sel.length === 1 ? safeFileName(collections[sel[0].id].name) : "Kumpulan-Ayat-" + sel.length + "-kumpulan-" + ymd;
    }
    let touched = false; fileIn.addEventListener("input", () => { touched = true; });
    const status = h("div", { class: "simple-dialog-hint", style: "min-height:1.2em" });
    box.appendChild(status);
    const go = btn("💾 Simpan File " + EXT, "primary", async () => {
      const sel = checks.filter((x) => x.cb.checked).map((x) => ({ id: x.id, col: collections[x.id] }));
      if (!sel.length) { status.textContent = "Pilih minimal satu kumpulan."; return; }
      setComputerName(nameIn.value);
      const info = Object.assign({}, device || { mode: getAppMode(), ips: [], platform: platformInfo(), address: location.href });
      info.computerName = nameIn.value.trim();
      const text = buildText(username, sel, info);
      const fname = safeFileName(fileIn.value || suggest()) + EXT;
      try { download(fname, text); } catch (e) { status.textContent = "Gagal membuat file: " + e.message; return; }
      const total = sel.reduce((n, s) => n + (s.col.items || []).length, 0);
      const spec = {}; sel.forEach((s) => { const c = countSpecial(s.col.items); Object.keys(c).forEach((k) => { spec[k] = (spec[k] || 0) + c[k]; }); });
      const specTxt = Object.keys(spec).map((k) => spec[k] + " " + MEDIA_TYPES[k]).join(", ");
      status.textContent = "✅ Tersimpan: " + fname + " (" + sel.length + " kumpulan, " + total + " item)." + (specTxt ? " Catatan: " + specTxt + " hanya membawa rujukan, bukan file aslinya." : "") + " Cek folder Unduhan.";
      go.textContent = "💾 Simpan lagi";
      if (opts.onDone) opts.onDone(fname);
    });
    function refresh() { if (!touched) fileIn.value = suggest(); }
    checks.forEach((x) => x.cb.addEventListener("change", refresh)); refresh();
    box.appendChild(h("div", { class: "simple-dialog-actions" }, [btn("Tutup", "", close), go]));
  }

  // ---- IMPOR
  function openImport(opts) {
    opts = opts || {};
    const username = opts.username !== undefined ? opts.username : curUser();
    if (typeof loadCollections !== "function") { alert("Modul Kumpulan Ayat belum dimuat."); return; }
    const { box, close } = dialog("📥 Impor Kumpulan Ayat dari File (" + EXT + ")");
    const body = h("div"); box.appendChild(body);
    stepPick();

    function stepPick() {
      body.innerHTML = "";
      body.appendChild(note("Pilih file " + EXT + " hasil “Simpan ke File”. Nama kumpulan lama akan diusulkan; kalau namanya sudah ada di sini, Anda harus menulis nama baru (kumpulan yang sudah ada tidak akan tertimpa)."));
      const fi = h("input", { type: "file", style: "width:100%" }); // tanpa accept: beberapa HP menyembunyikan ekstensi yang tidak dikenal
      body.appendChild(fi);
      const msg = h("div", { class: "simple-dialog-hint", style: "min-height:1.2em;color:#b00020" });
      body.appendChild(msg);
      fi.addEventListener("change", () => {
        const f = fi.files && fi.files[0]; if (!f) return;
        if (f.size > MAX_BYTES) { msg.textContent = "File terlalu besar (" + Math.round(f.size / 1048576) + " MB; batas " + (MAX_BYTES / 1048576) + " MB)."; return; }
        const fr = new FileReader();
        fr.onload = () => handleText(String(fr.result || ""), f.name);
        fr.onerror = () => { msg.textContent = "File tidak bisa dibaca."; };
        fr.readAsText(f, "utf-8");
      });
      body.appendChild(h("label", { text: "…atau tempel seluruh isi file di sini:", style: "display:block;margin-top:8px;font-weight:600" }));
      const ta = h("textarea", { rows: "4", style: "width:100%;box-sizing:border-box;font-family:monospace;font-size:12px" });
      body.appendChild(ta);
      body.appendChild(h("div", { class: "simple-dialog-actions" }, [btn("Batal", "", close), btn("Baca Tempelan", "", () => handleText(ta.value, "(tempelan)"))]));
      function handleText(text, fname) {
        const r = parse(text);
        if (!r.ok) { msg.textContent = "❌ " + r.error; return; }
        stepReview(r, fname);
      }
    }

    function stepReview(r, fname) {
      body.innerHTML = "";
      const d = r.data, m = d.meta || {};
      const existing = loadCollections(username);
      body.appendChild(note(
        "File: " + fname + "\nDiekspor: " + (d.exportedAt ? new Date(d.exportedAt).toLocaleString() : "-") + "\nDari pengguna: " + (m.pengguna || "-") +
        "\nNama komputer: " + (m.namaKomputer || "(tidak dicatat)") + "\nIP komputer: " + ((m.ipKomputer && m.ipKomputer.length) ? m.ipKomputer.join(", ") : "(tidak dicatat)") +
        "\nMode: " + ({ file: "File offline", local: "localhost", lan: "Jaringan lokal", web: "Web" }[m.mode] || (m.mode || "-")) + "\nPerangkat: " + (m.perangkat || "-"),
        "white-space:pre-wrap"));
      if (r.modified) body.appendChild(note("⚠️ Checksum tidak cocok: bagian DATA mungkin sudah diubah/terpotong. Data masih terbaca, tetapi periksa hasilnya sebelum dipakai.", "color:#a15c00;font-weight:600"));
      const rows = d.collections.map((c) => {
        const cb = h("input", { type: "checkbox" }); cb.checked = true;
        const inp = h("input", { type: "text", value: c.name, style: "width:100%;box-sizing:border-box" });
        const st = h("div", { class: "simple-dialog-hint", style: "margin:2px 0 0" });
        const sp = countSpecial(c.items), spTxt = Object.keys(sp).map((k) => sp[k] + " " + MEDIA_TYPES[k]).join(", ");
        const wrap = h("div", { style: "border:1px solid var(--rule);border-radius:8px;padding:6px 8px;margin-bottom:6px" }, [
          h("label", { style: "display:flex;gap:8px;align-items:center;font-weight:600" }, [cb, h("span", { text: (c.items || []).length + " item" + (spTxt ? " · " + spTxt + " (hanya rujukan)" : "") })]),
          h("div", { text: "Nama kumpulan (usulan = nama lama):", style: "font-size:12px;margin-top:4px" }), inp, st,
        ]);
        body.appendChild(wrap);
        return { c, cb, inp, st };
      });
      const result = h("div", { class: "simple-dialog-hint", style: "white-space:pre-wrap;min-height:1.2em" });
      body.appendChild(result);
      const save = btn("💾 Simpan ke Kumpulan Ayat", "primary", doSave);
      function validate() {
        const taken = new Set(Object.keys(existing).map((k) => normName(existing[k].name)));
        const seen = new Set(); let ok = true, any = false;
        rows.forEach((x) => {
          x.inp.disabled = !x.cb.checked;
          if (!x.cb.checked) { x.st.textContent = "Tidak diimpor."; x.st.style.color = ""; return; }
          any = true;
          const n = normName(x.inp.value);
          let msg = "", bad = false;
          if (!n) { msg = "Nama tidak boleh kosong."; bad = true; }
          else if (taken.has(n)) { msg = "⚠️ Nama ini SUDAH ADA di Kumpulan Ayat — tulis nama baru."; bad = true; }
          else if (seen.has(n)) { msg = "⚠️ Nama kembar dengan kumpulan lain yang sedang diimpor."; bad = true; }
          else msg = x.inp.value.trim() === x.c.name ? "✓ Nama lama bisa dipakai (belum ada yang sama)." : "✓ Akan disimpan sebagai nama baru.";
          if (n) seen.add(n);
          x.st.textContent = msg; x.st.style.color = bad ? "#b00020" : "#1b6e2b";
          if (bad) ok = false;
        });
        save.disabled = !(ok && any);
      }
      rows.forEach((x) => { x.inp.addEventListener("input", validate); x.cb.addEventListener("change", validate); });
      validate();
      function doSave() {
        const chosen = rows.filter((x) => x.cb.checked).map((x) => ({ col: x.c, name: x.inp.value }));
        const res = applyImport(username, chosen);
        if (!res.ok && !(res.saved && res.saved.length)) { result.style.color = "#b00020"; result.textContent = "❌ " + res.error; return; }
        const totalItems = res.saved.reduce((n, s) => n + s.items, 0);
        result.style.color = res.ok ? "#1b6e2b" : "#b00020";
        result.textContent = (res.ok ? "✅ Semua tersimpan & terverifikasi: " : "⚠️ Tersimpan tetapi " + res.error + "\n") + res.saved.map((s) => "• " + s.name + " (" + s.items + " item)").join("\n") + "\nTotal " + res.saved.length + " kumpulan, " + totalItems + " item.";
        save.disabled = true; rows.forEach((x) => { x.inp.disabled = true; x.cb.disabled = true; });
        closeBtn.textContent = "Selesai";
        if (opts.onDone) opts.onDone(res.saved.map((s) => s.id));
      }
      const closeBtn = btn("Batal", "", close);
      body.appendChild(h("div", { class: "simple-dialog-actions" }, [closeBtn, save]));
    }
  }

  window.BVP = { FORMAT, EXT, buildText, parse, applyImport, openExport, openImport, collectDeviceInfo, getComputerName, setComputerName, getAppMode, describeItem, fnv };
})();
