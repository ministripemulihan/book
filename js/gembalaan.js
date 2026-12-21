// ============================================================
//  🐑 PENGGEMBALAAN KAUM SALEH 2027 (book264)
//  Tambahan untuk gembala / admin yang membantu mencatat kartu
//  penggembalaan dari kertas ke web -- 1 website, bisa dipantau.
//  Backend: apps-script/PenggembalaanCode.gs (Sheet baru & terpisah)
//  Aturan inti:
//   - Gembala MENCENTANG siapa yang mau digembalakan (kolom Klaim).
//   - Domba TIDAK melihat siapa yang mencentang; domba hanya MEMILIH
//     gembalanya sendiri (tab "Gembala Saya"). Pilihan domba diutamakan.
//   - Pencatatan cepat: sekali sentuh per kotak, antre offline, kirim massal.
// ============================================================
(function () {
  "use strict";

  const LANGKAH = [
    "Membaca JPKOKYN 30 hari", "Membaca Alkitab 1 pasal / minggu", "Membaca FKKP / minggu",
    "Menjenguk saudara / minggu", "Persembahan pribadi", "Mengajak orang bersidang / bulan",
    "Doa bersama mitra / minggu", "Penyegaran pagi Zoom / minggu",
  ];
  const TAHAP_TEMA = { 1: "Kristus", 2: "Hayat", 3: "Kebenaran", 4: "Keselamatan" };
  const QUEUE_KEY = "gb_queue_v1";
  const CACHE_KEY = "gb_cache_v1";

  const S = {
    ready: false, loading: false, err: "", me: null, linked: null, gembala: [],
    items: [], tahap: {}, kunj: [], tab: "daftar",
    f: { kel: "Semua", mode: "semua", q: "" },
    cepat: { kel: "", q: 0, hanyaSaya: false },
    pantau: { q: 0 },
    queue: [], flushing: false, flushTimer: null, pw: "",
  };

  const $ = (id) => document.getElementById(id);
  const cfg = () => (typeof CONFIG !== "undefined" ? CONFIG : {});
  const tahunAktif = () => cfg().GEMBALAAN_TAHUN || 2027;
  const kelompokAktif = () => cfg().GEMBALAAN_KELOMPOK_AKTIF || ["Remaja", "Pemuda", "Saudara", "Saudari", "AKM"];
  const enabled = () => !!(cfg().GEMBALAAN_APPS_SCRIPT_URL && cfg().GEMBALAAN_APPS_SCRIPT_URL.indexOf("http") === 0);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const csv = (v) => (String(v || "").trim() ? String(v).split(",").map((x) => x.trim()).filter(Boolean) : []);
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const gname = (u) => { const g = S.gembala.find((x) => x.username === u); return g ? g.nama : (u || ""); };
  const umurDari = (v) => (Number(v) > 1900 ? new Date().getFullYear() - Number(v) : Number(v) || 0);
  const isAdmin = () => !!(S.me && S.me.admin);
  const isFull = () => !!(S.me && (S.me.supervisor || S.me.pencatat));
  const isStaff = () => !!(S.me && (S.me.supervisor || S.me.pencatat || S.me.gembala));
  const nowQ = () => { const d = new Date(); if (d.getFullYear() < tahunAktif()) return 1; if (d.getFullYear() > tahunAktif()) return 4; return Math.ceil((d.getMonth() + 1) / 3); };
  const grup = (n) => (n >= 6 ? "C" : n >= 4 ? "B" : n >= 1 ? "A" : "");

  function toast(msg) {
    let t = $("gbToast");
    if (!t) { t = document.createElement("div"); t.id = "gbToast"; t.className = "gb-toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2600);
  }

  // ---------------- API ----------------
  async function creds() {
    const u = (typeof currentUser !== "undefined" && currentUser) || "";
    if (!S.pw && typeof LocalDB !== "undefined") {
      try { const us = await LocalDB.getAllUsers(); const m = us.find((x) => x.username === u); S.pw = (m && m.password) || ""; } catch (e) { /* abaikan */ }
      try { S.pw = localStorage.getItem("bible_app_pw_override_v1_" + u) || S.pw; } catch (e) { /* abaikan */ }
    }
    return { u, p: S.pw };
  }
  async function api(type, body) {
    const c = await creds();
    const res = await fetch(cfg().GEMBALAAN_APPS_SCRIPT_URL, {
      method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(Object.assign({ type }, c, body || {})),
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const j = await res.json();
    if (j && j.error === "login") throw new Error("Login ditolak server (username/password tidak cocok dengan Sheet Pengguna).");
    return j;
  }

  // ---------------- antrean offline ----------------
  function loadQueue() { try { S.queue = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]"); } catch (e) { S.queue = []; } }
  function saveQueue() { try { localStorage.setItem(QUEUE_KEY, JSON.stringify(S.queue)); } catch (e) { /* penuh */ } }
  function saveCache() {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ items: S.items, tahap: S.tahap, kunj: S.kunj, gembala: S.gembala, me: S.me, linked: S.linked, u: currentUser })); } catch (e) { /* penuh */ }
  }
  function loadCache() {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (c && c.u === currentUser) { S.items = c.items || []; S.tahap = c.tahap || {}; S.kunj = c.kunj || []; S.gembala = c.gembala || []; S.me = c.me; S.linked = c.linked; return true; }
    } catch (e) { /* abaikan */ }
    return false;
  }
  function setPill() {
    const p = $("gbPill"); if (!p) return;
    if (!enabled()) { p.className = "gb-pill off"; p.textContent = "belum aktif"; return; }
    const n = S.queue.length;
    p.className = "gb-pill " + (n ? (navigator.onLine ? "wait" : "off") : "ok");
    p.textContent = n ? (navigator.onLine ? "⏳ " + n + " menunggu kirim" : "📴 " + n + " tersimpan di HP, kirim saat online") : "✓ tersimpan";
  }
  function enqueue(op) {
    if (op.op === "kunjungan_add" && S.kunj.some((k) => k.ID === op.kid)) { toast("Sudah tercatat, tidak ditambah lagi."); return false; }
    op.cid = uid("c"); S.queue.push(op); applyLocal(op); saveQueue(); saveCache(); setPill();
    clearTimeout(S.flushTimer); S.flushTimer = setTimeout(flush, 1200);
  }
  async function flush() {
    if (S.flushing || !S.queue.length || !navigator.onLine || !enabled()) { setPill(); return; }
    S.flushing = true;
    try {
      const chunk = S.queue.slice(0, 40);
      const j = await api("gb_batch", { ops: chunk });
      if (!j || !j.ok) throw new Error((j && j.error) || "gagal");
      const bad = [];
      j.results.forEach((r) => { if (!r.ok) bad.push(r.error || "?"); });
      const done = new Set(chunk.map((o) => o.cid));
      S.queue = S.queue.filter((o) => !done.has(o.cid));
      saveQueue();
      if (bad.length) toast("⚠️ " + bad.length + " catatan ditolak server: " + bad[0]);
    } catch (e) { /* tetap di antrean; coba lagi nanti */ }
    S.flushing = false; setPill();
    if (S.queue.length && navigator.onLine) { clearTimeout(S.flushTimer); S.flushTimer = setTimeout(flush, 4000); }
    else if (!S.queue.length) { try { await load(true); } catch (e) { /* abaikan */ } }
  }
  window.addEventListener("online", () => flush());

  // ---------------- terapkan perubahan lokal (optimistis) ----------------
  const item = (id) => S.items.find((x) => x.ID === id);
  const tkey = (id, q) => id + "|" + tahunAktif() + "|" + q;
  function recalcUtama(a) {
    if (a.Pilihan) { a.Utama = a.Pilihan; a.Sumber = "domba"; return; }
    if (a.Sumber === "admin" && a.Utama) return;
    const kl = csv(a.Klaim);
    if (kl.length) { a.Utama = kl[0]; a.Sumber = "gembala"; } else { a.Utama = ""; a.Sumber = ""; }
  }
  function applyLocal(op) {
    const me = S.me ? S.me.username : "";
    if (op.op === "anggota_add") {
      let a = item(op.id);
      if (!a) { a = { ID: op.id, Aktif: "Y", Status: "R", Langkah: "", Klaim: "", Utama: "", Sumber: "" }; S.items.push(a); }
      Object.assign(a, op.data || {});
      if (op.klaim) { const kl = csv(a.Klaim); if (kl.indexOf(me) < 0) kl.push(me); a.Klaim = kl.join(","); recalcUtama(a); }
      a.mine = true; a.klaimSaya = !!op.klaim;
    } else if (op.op === "anggota_set") {
      const a = item(op.id); if (a) Object.assign(a, op.data || {});
    } else if (op.op === "klaim") {
      const a = item(op.id); if (!a) return;
      let kl = csv(a.Klaim).filter((x) => x !== me); if (op.on) kl.push(me);
      a.Klaim = kl.join(","); a.klaimSaya = !!op.on; a.mine = !!op.on || a.Utama === me; recalcUtama(a);
    } else if (op.op === "tetapkan") {
      const a = item(op.id); if (!a) return;
      if (op.gembala) { a.Utama = op.gembala; a.Sumber = "admin"; a.Pilihan = ""; } else { a.Utama = ""; a.Sumber = ""; a.Pilihan = ""; recalcUtama(a); }
    } else if (op.op === "tahap_set") {
      const k = tkey(op.id, op.q);
      const t = S.tahap[k] || { AnggotaID: op.id, Tahun: tahunAktif(), Q: op.q };
      S.tahap[k] = Object.assign(t, op.fields || {});
    } else if (op.op === "kunjungan_add") {
      S.kunj.push({ ID: op.kid, AnggotaID: op.id, Tanggal: op.tanggal, Jenis: op.jenis, Ket: op.ket || "", Oleh: me });
    } else if (op.op === "kunjungan_del") {
      S.kunj = S.kunj.filter((k) => k.ID !== op.kid);
    }
  }

  // ---------------- muat data ----------------
  async function load(quiet) {
    if (!enabled()) return;
    if (!quiet) { S.loading = true; S.err = ""; renderBody(); }
    try {
      const me = await api("gb_me");
      if (!me.ok) throw new Error(me.error || "gagal");
      S.me = me.me; S.linked = me.linked || null; S.gembala = me.gembalaList || [];
      if (isStaff()) {
        const j = await api("gb_list", { tahun: tahunAktif() });
        if (!j.ok) throw new Error(j.error || "gagal");
        S.items = j.items || []; S.akun = j.akun || []; S.gembala = j.gembalaList || S.gembala;
        S.tahap = {}; (j.tahap || []).forEach((t) => { S.tahap[t.AnggotaID + "|" + t.Tahun + "|" + t.Q] = t; });
        S.kunj = j.kunjungan || [];
        // antrean yang belum terkirim tetap menang atas data server
        const pend = S.queue.slice(); pend.forEach(applyLocal);
      }
      S.ready = true; S.err = ""; saveCache();
    } catch (e) {
      S.err = String(e.message || e);
      if (!S.ready) loadCache() && (S.ready = true);
    }
    S.loading = false;
    if (!$("gembalaanPanel").hidden) renderBody();
  }

  // ---------------- panel ----------------
  window.showGembalaanPanel = async function () {
    hideAllPanels();
    const p = $("gembalaanPanel"); p.hidden = false;
    try { logActivity("Penggembalaan"); } catch (e) { /* abaikan */ }
    loadQueue();
    if (!S.ready) loadCache() && (S.ready = true);
    if (!S.cepat.q) S.cepat.q = nowQ();
    if (!S.pantau.q) S.pantau.q = nowQ();
    renderShell();
    await load(S.ready);
    flush();
  };

  function renderShell() {
    const p = $("gembalaanPanel");
    p.innerHTML = '<h2>🐑 Penggembalaan 2027 <span id="gbPill" class="gb-pill ok">✓ tersimpan</span></h2>' +
      '<p class="gb-hint">Tambahan untuk membantu mencatat kartu di kertas. Kertas tetap sah.</p>' +
      '<div id="gbTabs" class="curhat-tabs"></div><div id="gbBody"></div>';
    if (!enabled()) { setPill(); $("gbBody").innerHTML = '<p class="media-empty">Fitur belum diaktifkan. Isi CONFIG.GEMBALAAN_APPS_SCRIPT_URL di js/config.js (cara pasang: apps-script/PenggembalaanCode.gs).</p>'; return; }
    renderTabs(); renderBody(); setPill();
  }
  function tabsFor() {
    const t = [];
    if (isStaff()) t.push(["daftar", "📋 Daftar"], ["cepat", "⚡ Catat Cepat"], ["tambah", "➕ Tambah"], ["pantau", "📊 Pantau"]);
    t.push(["saya", "🐑 Gembala Saya"]);
    return t;
  }
  function renderTabs() {
    const box = $("gbTabs"); if (!box) return;
    const tabs = tabsFor();
    // Jangan mengunci tab sebelum peran (me) diketahui -- kalau tidak, staf ikut terkunci di "Gembala Saya".
    if (S.me && !tabs.some((x) => x[0] === S.tab)) S.tab = tabs[0][0];
    box.innerHTML = "";
    tabs.forEach(([k, label]) => {
      const b = document.createElement("button"); b.type = "button";
      b.className = "chip-btn" + (S.tab === k ? " active" : ""); b.textContent = label;
      b.addEventListener("click", () => { S.tab = k; renderTabs(); renderBody(); });
      box.appendChild(b);
    });
  }
  function renderBody() {
    const box = $("gbBody"); if (!box) return;
    if (!enabled()) return;
    renderTabs();
    if (S.loading && !S.ready) { box.innerHTML = '<p class="media-empty">Memuat…</p>'; return; }
    const err = S.err ? '<p class="gb-err">⚠️ ' + esc(S.err) + (S.ready ? " (menampilkan data tersimpan di HP)" : "") + "</p>" : "";
    box.innerHTML = err + '<div id="gbMain"></div>';
    const m = $("gbMain");
    if (!S.ready) return;
    if (S.tab === "daftar") viewDaftar(m);
    else if (S.tab === "cepat") viewCepat(m);
    else if (S.tab === "tambah") viewTambah(m);
    else if (S.tab === "pantau") viewPantau(m);
    else viewSaya(m);
  }

  // ---------------- komponen kecil ----------------
  function chips(box, opts, cur, onPick) {
    const w = document.createElement("div"); w.className = "gb-chips";
    opts.forEach(([v, label]) => {
      const b = document.createElement("button"); b.type = "button";
      b.className = "chip-btn" + (cur === v ? " active" : ""); b.textContent = label;
      b.addEventListener("click", () => onPick(v)); w.appendChild(b);
    });
    box.appendChild(w); return w;
  }
  function kelChips(box, cur, onPick, withAll) {
    const o = (withAll ? [["Semua", "Semua"]] : []).concat(kelompokAktif().map((k) => [k, k]));
    chips(box, o, cur, onPick);
  }
  function stepsOf(a) { return csv(a.Langkah).map(Number).filter((n) => n >= 1 && n <= 8); }
  function canDetail(a) { return isFull() || a.mine || a.klaimSaya; }
  function statusBadge(a) {
    const s = a.Status === "B" ? "🆕 Baru dibaptis" : a.Status === "K" ? "📚 Kelas pembinaan" : "";
    return s ? '<span class="gb-badge">' + s + "</span>" : "";
  }

  // ---------------- TAB: DAFTAR ----------------
  function viewDaftar(m) {
    const bar = document.createElement("div"); bar.className = "gb-bar"; m.appendChild(bar);
    kelChips(bar, S.f.kel, (v) => { S.f.kel = v; renderBody(); }, true);
    chips(bar, [["semua", "Semua"], ["saya", "Yang saya pegang"], ["belum", "Belum ada gembala"]], S.f.mode, (v) => { S.f.mode = v; renderBody(); });
    const inp = document.createElement("input"); inp.type = "search"; inp.className = "gb-search"; inp.placeholder = "🔎 Cari nama…"; inp.value = S.f.q;
    bar.appendChild(inp);
    const list = document.createElement("div"); list.className = "gb-list"; m.appendChild(list);
    const draw = () => {
      const q = S.f.q.toLowerCase();
      const rows = S.items.filter((a) => {
        if (S.f.kel !== "Semua" && a.Kelompok !== S.f.kel) return false;
        if (q && String(a.Nama).toLowerCase().indexOf(q) < 0) return false;
        const ada = !!(a.Utama || csv(a.Klaim).length || a.Klaim === "ada");
        if (S.f.mode === "saya" && !(a.mine || a.klaimSaya)) return false;
        if (S.f.mode === "belum" && ada) return false;
        return true;
      }).sort((a, b) => String(a.Nama).localeCompare(String(b.Nama)));
      list.innerHTML = rows.length ? "" : '<p class="media-empty">Belum ada nama di sini. Pakai tab ➕ Tambah untuk memasukkan dari kertas.</p>';
      rows.forEach((a) => list.appendChild(rowEl(a)));
      const n = document.createElement("p"); n.className = "gb-hint"; n.textContent = rows.length + " orang"; list.appendChild(n);
    };
    inp.addEventListener("input", () => { S.f.q = inp.value; draw(); });
    draw();
  }
  function rowEl(a) {
    const r = document.createElement("div"); r.className = "gb-row" + (a.klaimSaya ? " mine" : "");
    const cb = document.createElement("button"); cb.type = "button"; cb.className = "gb-claim" + (a.klaimSaya ? " on" : "");
    cb.title = "Centang = saya yang menggembalakan"; cb.textContent = a.klaimSaya ? "🐑✓" : "🐑";
    cb.disabled = !(S.me && S.me.gembala);
    cb.addEventListener("click", (e) => { e.stopPropagation(); enqueue({ op: "klaim", id: a.ID, on: !a.klaimSaya }); renderBody(); });
    const info = document.createElement("div"); info.className = "gb-info";
    const n = stepsOf(a).length;
    const gem = a.Utama && canDetail(a) ? "Gembala: " + esc(gname(a.Utama)) : (a.Utama || a.Klaim ? "sudah ada gembala" : '<b class="gb-red">belum ada gembala</b>');
    info.innerHTML = "<b>" + esc(a.Nama) + "</b> <small>" + esc(a.Kelompok) + (a.Usia ? " · " + umurDari(a.Usia) + " th" : "") + "</small> " + statusBadge(a) + ' <small>' + (a.Username ? "✅ punya akun" : "⚪ belum tertaut") + "</small>" +
      "<br><small>" + gem + (canDetail(a) ? " · " + n + " langkah" + (grup(n) ? " (" + grup(n) + ")" : "") : "") + "</small>";
    info.addEventListener("click", () => { if (canDetail(a)) openKartu(a.ID); else toast("Centang 🐑 dulu kalau Anda yang menggembalakan; detail terbuka setelah itu."); });
    r.appendChild(cb); r.appendChild(info);
    return r;
  }

  // ---------------- TAB: CATAT CEPAT ----------------
  const CYC_LANGKAH = ["", "Ya", "Sebagian", "Belum"];
  const CYC_MENEMANI = ["", "Ya", "Belum"];
  const ICON = { "": "·", Ya: "✅", Sebagian: "🟡", Belum: "❌" };
  function viewCepat(m) {
    if (!S.cepat.kel) S.cepat.kel = kelompokAktif()[0];
    const bar = document.createElement("div"); bar.className = "gb-bar"; m.appendChild(bar);
    kelChips(bar, S.cepat.kel, (v) => { S.cepat.kel = v; renderBody(); });
    chips(bar, [1, 2, 3, 4].map((q) => [q, "Q" + q + " " + TAHAP_TEMA[q]]), S.cepat.q, (v) => { S.cepat.q = v; renderBody(); });
    if (isFull()) chips(bar, [[false, "Semua"], [true, "Hanya yang saya pegang"]], S.cepat.hanyaSaya, (v) => { S.cepat.hanyaSaya = v; renderBody(); });
    const hint = document.createElement("p"); hint.className = "gb-hint";
    hint.textContent = "Sentuh kotak = centang / batal. Kolom Langkah & Menemani: sentuh berulang untuk ganti ✅ 🟡 ❌. Tersimpan otomatis.";
    m.appendChild(hint);
    const rows = S.items.filter((a) => a.Kelompok === S.cepat.kel && canDetail(a) && (!S.cepat.hanyaSaya || a.mine || a.klaimSaya))
      .sort((a, b) => String(a.Nama).localeCompare(String(b.Nama)));
    if (!rows.length) { m.insertAdjacentHTML("beforeend", '<p class="media-empty">Belum ada orang yang Anda pegang di kelompok ini. Centang 🐑 di tab Daftar, atau Tambah dulu.</p>'); return; }
    const wrap = document.createElement("div"); wrap.className = "gb-tablewrap";
    const tb = document.createElement("table"); tb.className = "gb-table";
    tb.innerHTML = "<thead><tr><th>Nama</th><th>Doa<br>1</th><th>Doa<br>2</th><th>Doa<br>3</th><th>Temu<br>pribadi</th><th>Tinjau<br>langkah</th><th>Langkah<br>dijalani</th><th>Gembala<br>menemani</th><th>Kunjungan<br>dalam/luar</th></tr></thead>";
    const body = document.createElement("tbody");
    rows.forEach((a) => {
      const t = S.tahap[tkey(a.ID, S.cepat.q)] || {};
      const tr = document.createElement("tr");
      const td0 = document.createElement("td"); td0.className = "gb-name"; td0.textContent = a.Nama; td0.addEventListener("click", () => openKartu(a.ID)); tr.appendChild(td0);
      ["Doa1", "Doa2", "Doa3", "Temu", "Tinjau"].forEach((f) => {
        const td = document.createElement("td"); const b = document.createElement("button"); b.type = "button";
        const on = t[f] === "Y" || t[f] === true; b.className = "gb-cell" + (on ? " on" : ""); b.textContent = on ? "✓" : "○";
        b.addEventListener("click", () => { const nv = on ? "" : "Y"; enqueue({ op: "tahap_set", id: a.ID, q: S.cepat.q, tahun: tahunAktif(), fields: { [f]: nv } }); const nt = S.tahap[tkey(a.ID, S.cepat.q)] || {}; const nn = nt[f] === "Y"; b.className = "gb-cell" + (nn ? " on" : ""); b.textContent = nn ? "✓" : "○"; });
        td.appendChild(b); tr.appendChild(td);
      });
      [["Langkah", CYC_LANGKAH], ["Menemani", CYC_MENEMANI]].forEach(([f, cyc]) => {
        const td = document.createElement("td"); const b = document.createElement("button"); b.type = "button"; b.className = "gb-cell wide";
        const paint = () => { const v = (S.tahap[tkey(a.ID, S.cepat.q)] || {})[f] || ""; b.textContent = ICON[v]; b.className = "gb-cell wide" + (v ? " on" : ""); };
        paint();
        b.addEventListener("click", () => { const cur = (S.tahap[tkey(a.ID, S.cepat.q)] || {})[f] || ""; const nv = cyc[(cyc.indexOf(cur) + 1) % cyc.length]; enqueue({ op: "tahap_set", id: a.ID, q: S.cepat.q, tahun: tahunAktif(), fields: { [f]: nv } }); paint(); });
        td.appendChild(b); tr.appendChild(td);
      });
      const tdK = document.createElement("td"); tdK.className = "gb-kunj";
      const cnt = () => { const ks = S.kunj.filter((k) => k.AnggotaID === a.ID); return ks.filter((k) => k.Jenis === "Dalam").length + "d/" + ks.filter((k) => k.Jenis === "Luar").length + "l"; };
      const lbl = document.createElement("span"); lbl.textContent = cnt(); tdK.appendChild(lbl);
      ["Dalam", "Luar"].forEach((j) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "gb-mini"; b.textContent = "＋" + j[0]; b.title = "Catat kunjungan " + j.toLowerCase() + " hari ini";
        b.addEventListener("click", () => { if (enqueue({ op: "kunjungan_add", id: a.ID, kid: ["K", a.ID, today(), j].join("-"), tanggal: today(), jenis: j, ket: "" }) === false) return; lbl.textContent = cnt(); toast("Kunjungan " + j.toLowerCase() + " dicatat: " + a.Nama); });
        tdK.appendChild(b);
      });
      tr.appendChild(tdK); body.appendChild(tr);
    });
    tb.appendChild(body); wrap.appendChild(tb); m.appendChild(wrap);
  }

  // ---------------- TAB: TAMBAH ----------------
  const norm = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  // mirip = semua kata nama yang pendek ada di nama yang panjang, dan usia tidak beda > 2 tahun
  function mirip(n1, u1, n2, u2) {
    const a = norm(n1).split(" "), b = norm(n2).split(" ");
    const [p, q] = a.length <= b.length ? [a, b] : [b, a];
    return !!p[0] && p.every((w) => q.indexOf(w) >= 0) && (!u1 || !u2 || Math.abs(umurDari(u1) - umurDari(u2)) <= 2);
  }
  function viewTambah(m) {
    const f = document.createElement("div"); f.className = "curhat-form";
    f.innerHTML = '<h3>➕ Salin dari kertas</h3>' +
      '<label>Kelompok<select id="gbAddKel">' + kelompokAktif().map((k) => "<option>" + k + "</option>").join("") + "</select></label>" +
      '<label>Status<select id="gbAddStatus"><option value="R">Reguler</option><option value="B">Baru dibaptis</option><option value="K">Kelas pembinaan</option></select></label>' +
      '<label>Balai sidang / distrik (boleh kosong)<input id="gbAddBalai" type="text"></label>' +
      '<label>Nama — satu orang per baris. Boleh tambah L/P dipisah koma' + (isAdmin() ? " dan tahun lahir" : "") + ', mis. <i>Maria, P</i><textarea id="gbAddNames" rows="8" placeholder="Maria, P&#10;Yohanes, L&#10;Debora"></textarea></label>' +
      (S.me && S.me.gembala ? '<label class="gb-inline"><input id="gbAddKlaim" type="checkbox" checked> Saya yang menggembalakan mereka</label>' : "") +
      '<label class="gb-inline"><input id="gbAddPaksa" type="checkbox"> Tetap tambahkan nama yang mirip (memang orang lain)</label>' +
      '<button id="gbAddGo" class="chip-btn active" type="button">Tambahkan semua</button><div id="gbAddRes" class="gb-hint"></div>';
    m.appendChild(f);
    $("gbAddGo").addEventListener("click", () => {
      const kel = $("gbAddKel").value, st = $("gbAddStatus").value, balai = $("gbAddBalai").value.trim();
      const klaim = $("gbAddKlaim") ? $("gbAddKlaim").checked : false;
      const lines = $("gbAddNames").value.split(/\n+/).map((x) => x.trim()).filter(Boolean);
      let added = 0, skipped = [], sisa = [], akunInfo = [];
      const paksa = $("gbAddPaksa").checked;
      lines.forEach((ln) => {
        const p = ln.split(/[,\t;]/).map((x) => x.trim());
        const nama = p[0]; if (!nama) return;
        let usia = "", jk = "";
        p.slice(1).forEach((x) => { if (isAdmin() && /^(19|20)\d\d$/.test(x)) usia = x; else if (/^[LP]$/i.test(x)) jk = x.toUpperCase(); });
        const sama = S.items.find((x) => mirip(x.Nama, x.Usia, nama, usia));
        if (sama && !paksa) { skipped.push(nama + " (mirip " + sama.Nama + ", " + sama.Kelompok + ")"); sisa.push(ln); return; }
        const ak = (S.akun || []).filter((x) => mirip(x.nama || x.username, "", nama, ""));
        if (ak.length) akunInfo.push(nama + " → " + ak.map((x) => x.username).join(" / "));
        enqueue({ op: "anggota_add", id: uid("A"), klaim, paksa, data: { Nama: nama, Kelompok: kel, Status: st, Usia: usia, JK: jk, Balai: balai, Aktif: "Y" } });
        added++;
      });
      $("gbAddRes").textContent = "✅ " + added + " nama ditambahkan" + (skipped.length ? " · belum ditambahkan: " + skipped.join(", ") : "") + (akunInfo.length ? " · mungkin sudah punya akun: " + akunInfo.join("; ") : "") + (added && st === "B" ? " · Baru dibaptis: isi Gembala Pembina di kartunya." : "");
      $("gbAddNames").value = sisa.join("\n"); $("gbAddPaksa").checked = false;
    });
  }

  // ---------------- TAB: PANTAU ----------------
  function qDone(a, q, f) { const t = S.tahap[tkey(a.ID, q)] || {}; return t[f] === "Y"; }
  function pct(n, d) { return d ? Math.round((n * 100) / d) : 0; }
  function bar(n, d) { return '<span class="gb-bar-o"><span class="gb-bar-i" style="width:' + pct(n, d) + '%"></span></span> ' + n + "/" + d; }
  function viewPantau(m) {
    const q = S.pantau.q;
    const top = document.createElement("div"); top.className = "gb-bar"; m.appendChild(top);
    chips(top, [1, 2, 3, 4].map((x) => [x, "Q" + x + " " + TAHAP_TEMA[x]]), q, (v) => { S.pantau.q = v; renderBody(); });
    m.insertAdjacentHTML("beforeend", '<p class="gb-hint">' + (isFull() ? "Semua orang yang tercatat." : "Hanya orang yang Anda pegang.") + " Alurnya dari kiri ke kanan: terdaftar → punya gembala → pilih 3+ langkah → doa bersama → temu pribadi → tinjau langkah.</p>");
    const scope = S.items.filter((a) => canDetail(a));
    const sec = document.createElement("div"); m.appendChild(sec);
    let html = '<div class="gb-tablewrap"><table class="gb-table gb-sum"><thead><tr><th>Kelompok</th><th>Orang</th><th>Punya gembala</th><th>≥3 langkah</th><th>Doa bersama</th><th>Temu pribadi</th><th>Tinjau</th></tr></thead><tbody>';
    const kels = kelompokAktif().concat(["Semua"]);
    kels.forEach((k) => {
      const rows = k === "Semua" ? scope : scope.filter((a) => a.Kelompok === k); if (!rows.length) return;
      const n = rows.length;
      html += "<tr" + (k === "Semua" ? ' class="gb-total"' : "") + "><td><b>" + k + "</b></td><td>" + n + "</td><td>" + bar(rows.filter((a) => a.Utama || csv(a.Klaim).length).length, n) + "</td><td>" + bar(rows.filter((a) => stepsOf(a).length >= 3).length, n) +
        "</td><td>" + bar(rows.filter((a) => ["Doa1", "Doa2", "Doa3"].some((f) => qDone(a, q, f))).length, n) + "</td><td>" + bar(rows.filter((a) => qDone(a, q, "Temu")).length, n) + "</td><td>" + bar(rows.filter((a) => qDone(a, q, "Tinjau")).length, n) + "</td></tr>";
    });
    html += "</tbody></table></div>";
    sec.innerHTML = html;

    const need = [
      ["🔴 Belum ada gembala", scope.filter((a) => !a.Utama && !csv(a.Klaim).length)],
      ["🆕 Baru dibaptis tanpa gembala pembina", scope.filter((a) => a.Status === "B" && !String(a.Pembina || "").trim())],
      ["📝 Belum memilih 3 langkah", scope.filter((a) => stepsOf(a).length < 3)],
      ["🤝 Belum temu pribadi di Q" + q, scope.filter((a) => (a.Utama || csv(a.Klaim).length) && !qDone(a, q, "Temu"))],
    ];
    need.forEach(([title, rows]) => {
      const d = document.createElement("details"); d.className = "gb-details";
      d.innerHTML = "<summary>" + title + " <b>(" + rows.length + ")</b></summary>";
      const ul = document.createElement("div"); ul.className = "gb-names";
      rows.slice(0, 200).forEach((a) => { const s = document.createElement("button"); s.type = "button"; s.className = "gb-name-btn"; s.textContent = a.Nama + " · " + a.Kelompok; s.addEventListener("click", () => openKartu(a.ID)); ul.appendChild(s); });
      if (!rows.length) ul.textContent = "Tidak ada 🎉";
      d.appendChild(ul); m.appendChild(d);
    });

    // beban gembala
    const per = {};
    scope.forEach((a) => { const g = a.Utama; if (!g) return; (per[g] = per[g] || { n: 0, d: 0, l: 0 }).n++; });
    S.kunj.filter((k) => String(k.Tanggal).slice(0, 4) === String(tahunAktif())).forEach((k) => { const a = item(k.AnggotaID); if (!a || !a.Utama) return; const p = (per[a.Utama] = per[a.Utama] || { n: 0, d: 0, l: 0 }); if (k.Jenis === "Luar") p.l++; else p.d++; });
    const gs = Object.keys(per).sort();
    if (gs.length) {
      let h = '<h3 class="gb-h3">Beban gembala & kunjungan (target 12 dalam + 12 luar / tahun / orang)</h3><div class="gb-tablewrap"><table class="gb-table"><thead><tr><th>Gembala</th><th>Orang</th><th>Kunj. dalam</th><th>Kunj. luar</th></tr></thead><tbody>';
      gs.forEach((g) => { h += "<tr><td>" + esc(gname(g)) + "</td><td>" + per[g].n + "</td><td>" + per[g].d + "</td><td>" + per[g].l + "</td></tr>"; });
      m.insertAdjacentHTML("beforeend", h + "</tbody></table></div>");
    }
    const ex = document.createElement("button"); ex.type = "button"; ex.className = "chip-btn"; ex.textContent = "⬇️ Unduh Register (CSV)";
    ex.addEventListener("click", exportCsv); m.appendChild(ex);
  }
  function exportCsv() {
    const rows = [["Nama", "Kelompok", "Status", "Gembala", "Pembina", "Langkah", "Q1 Temu", "Q2 Temu", "Q3 Temu", "Q4 Temu", "Q1 Tinjau", "Q2 Tinjau", "Q3 Tinjau", "Q4 Tinjau"]];
    S.items.filter(canDetail).forEach((a) => rows.push([a.Nama, a.Kelompok, a.Status, gname(a.Utama), gname(a.Pembina), a.Langkah]
      .concat([1, 2, 3, 4].map((q) => (qDone(a, q, "Temu") ? "✓" : ""))).concat([1, 2, 3, 4].map((q) => (qDone(a, q, "Tinjau") ? "✓" : "")))));
    const txt = rows.map((r) => r.map((c) => '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + txt], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "register-penggembalaan-" + tahunAktif() + ".csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // ---------------- TAB: GEMBALA SAYA (untuk domba) ----------------
  function viewSaya(m) {
    const box = document.createElement("div"); box.className = "curhat-form"; m.appendChild(box);
    if (!S.linked) {
      box.innerHTML = "<h3>🐑 Gembala Saya</h3><p>Cari nama Anda dulu (nama yang sudah dicatat pengurus), lalu pilih gembala Anda.</p>" +
        '<label>Ketik nama Anda<input id="gbFind" type="text" placeholder="min. 2 huruf"></label><div id="gbFindRes"></div>' +
        '<p class="gb-hint">Nama belum ada? Minta pengurus / gembala menambahkannya di tab ➕ Tambah.</p>';
      let tm; $("gbFind").addEventListener("input", () => {
        clearTimeout(tm); tm = setTimeout(async () => {
          const q = $("gbFind").value.trim(); const r = $("gbFindRes"); if (q.length < 2) { r.innerHTML = ""; return; }
          try {
            const j = await api("gb_find_name", { q }); r.innerHTML = "";
            (j.items || []).forEach((it) => {
              const b = document.createElement("button"); b.type = "button"; b.className = "chip-btn"; b.textContent = it.Nama + " (" + it.Kelompok + ") — Ini saya";
              b.addEventListener("click", async () => { const k = await api("gb_link", { id: it.ID }); if (k.ok) { toast("Tertaut ✓"); await load(true); } else toast("⚠️ " + (k.error || "gagal")); });
              r.appendChild(b);
            });
            if (!(j.items || []).length) r.textContent = "Tidak ditemukan.";
          } catch (e) { r.textContent = "Butuh internet: " + e.message; }
        }, 400);
      });
      return;
    }
    const cur = S.linked.Pilihan || "";
    box.innerHTML = "<h3>🐑 Gembala Saya</h3><p>Halo, <b>" + esc(S.linked.Nama) + "</b>. Pilih gembala yang Anda inginkan menemani Anda. Pilihan Anda yang diutamakan.</p>" +
      '<label>Gembala pilihan saya<select id="gbPick"><option value="">— belum memilih —</option>' + S.gembala.map((g) => '<option value="' + esc(g.username) + '"' + (g.username === cur ? " selected" : "") + ">" + esc(g.nama) + "</option>").join("") + "</select></label>" +
      '<button id="gbPickGo" class="chip-btn active" type="button">Simpan pilihan</button><div id="gbPickRes" class="gb-hint"></div>';
    $("gbPickGo").addEventListener("click", async () => {
      try { const j = await api("gb_pick", { gembala: $("gbPick").value }); if (j.ok) { S.linked.Pilihan = j.Pilihan; $("gbPickRes").textContent = "✅ Tersimpan."; saveCache(); } else $("gbPickRes").textContent = "⚠️ " + (j.error || "gagal"); }
      catch (e) { $("gbPickRes").textContent = "⚠️ Butuh internet: " + e.message; }
    });
  }

  // ---------------- KARTU (detail satu orang) ----------------
  function openKartu(id) {
    const a = item(id); if (!a) return;
    const old = $("gbKartu"); if (old) old.remove();
    const ov = document.createElement("div"); ov.id = "gbKartu"; ov.className = "gb-overlay";
    const card = document.createElement("div"); card.className = "gb-card"; ov.appendChild(card);
    const close = () => { ov.remove(); renderBody(); };
    ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
    const full = isFull();
    const gOpts = (sel) => '<option value="">—</option>' + S.gembala.map((g) => '<option value="' + esc(g.username) + '"' + (g.username === sel ? " selected" : "") + ">" + esc(g.nama) + "</option>").join("");
    const stepsHtml = () => LANGKAH.map((t, i) => '<button type="button" class="gb-step' + (stepsOf(a).indexOf(i + 1) >= 0 ? " on" : "") + '" data-n="' + (i + 1) + '">' + (stepsOf(a).indexOf(i + 1) >= 0 ? "☑" : "☐") + " " + (i + 1) + ". " + esc(t) + "</button>").join("");
    card.innerHTML = '<button class="gb-x" type="button">✕</button><h3>' + esc(a.Nama) + "</h3>" +
      '<div class="gb-grid">' +
      '<label>Nama<input data-f="Nama" value="' + esc(a.Nama) + '"></label>' +
      '<label>Kelompok<select data-f="Kelompok">' + kelompokAktif().map((k) => "<option" + (k === a.Kelompok ? " selected" : "") + ">" + k + "</option>").join("") + "</select></label>" +
      '<label>L/P<select data-f="JK"><option></option><option' + (a.JK === "L" ? " selected" : "") + ">L</option><option" + (a.JK === "P" ? " selected" : "") + ">P</option></select></label>" +
      (isAdmin() ? '<label>Tahun lahir<input data-f="Usia" type="number" min="1900" max="2100" value="' + esc(a.Usia) + '"></label>' : "") +
      '<label>Balai / distrik<input data-f="Balai" value="' + esc(a.Balai) + '"></label>' +
      '<label>Cara dihubungi<select data-f="CaraHubung">' + ["", "Punya HP", "Tidak punya HP", "Telepon keluarga", "Kunjungan"].map((x) => "<option" + (x === a.CaraHubung ? " selected" : "") + ">" + x + "</option>").join("") + "</select></label>" +
      '<label>Nomor / lewat siapa<input data-f="Kontak" value="' + esc(a.Kontak) + '"></label>' +
      '<label>Status<select data-f="Status"><option value="R"' + (a.Status === "R" ? " selected" : "") + '>Reguler</option><option value="B"' + (a.Status === "B" ? " selected" : "") + '>Baru dibaptis</option><option value="K"' + (a.Status === "K" ? " selected" : "") + ">Kelas pembinaan</option></select></label>" +
      '<label>Tanggal baptis<input data-f="TglBaptis" type="date" value="' + esc(a.TglBaptis) + '"></label>' +
      (full ? '<label>Gembala utama<select id="gbUtama">' + gOpts(a.Utama) + '</select></label><label>Gembala alternatif<select data-f="Alt">' + gOpts(a.Alt) + '</select></label><label>Gembala pembina (baru dibaptis)<select data-f="Pembina">' + gOpts(a.Pembina) + '</select></label><label>Mulai pembinaan<input data-f="MulaiPembinaan" type="date" value="' + esc(a.MulaiPembinaan) + '"></label>'
        : "<label>Gembala utama<input disabled value=\"" + esc(gname(a.Utama)) + '"></label>') +
      "</div>" +
      '<h4>Tiga langkah saya <small id="gbGrp"></small></h4><div id="gbSteps" class="gb-steps">' + stepsHtml() + "</div>" +
      '<h4>Persekutuan 3 bulanan</h4><div id="gbQs"></div>' +
      '<h4>Catatan kunjungan</h4><div id="gbKList"></div>' +
      '<div class="gb-kadd"><input id="gbKtgl" type="date" value="' + today() + '"><select id="gbKjenis"><option>Dalam</option><option>Luar</option></select><input id="gbKket" placeholder="Keterangan singkat"><button id="gbKadd" class="chip-btn" type="button">＋ Catat</button></div>' +
      '<h4>Pokok doa & hal yang ingin dipelajari</h4><label>Pokok doa<textarea data-f="PokokDoa" rows="2">' + esc(a.PokokDoa) + '</textarea></label><label>Ingin dipelajari<textarea data-f="IngInDipelajari" rows="2">' + esc(a.IngInDipelajari) + "</textarea></label>" +
      '<button id="gbSave" class="chip-btn active" type="button">💾 Simpan data</button>';
    document.body.appendChild(ov);
    card.querySelector(".gb-x").addEventListener("click", close);
    const grpLabel = () => { const n = stepsOf(a).length; $("gbGrp").textContent = n ? "· " + n + " langkah → Kelompok " + grup(n) + (n < 3 ? " (anjuran minimal 3)" : "") : "· belum memilih"; };
    grpLabel();
    $("gbSteps").addEventListener("click", (e) => {
      const b = e.target.closest(".gb-step"); if (!b) return;
      const n = Number(b.dataset.n); const cur = stepsOf(a); const nx = cur.indexOf(n) >= 0 ? cur.filter((x) => x !== n) : cur.concat(n).sort((x, y) => x - y);
      enqueue({ op: "anggota_set", id: a.ID, data: { Langkah: nx.join(",") } }); $("gbSteps").innerHTML = stepsHtml(); grpLabel();
    });
    const drawQs = () => {
      const w = $("gbQs"); w.innerHTML = "";
      [1, 2, 3, 4].forEach((q) => {
        const t = S.tahap[tkey(a.ID, q)] || {}; const row = document.createElement("div"); row.className = "gb-qrow";
        row.innerHTML = "<b>Q" + q + "</b> <small>" + TAHAP_TEMA[q] + "</small> ";
        [["Doa1", "Doa 1"], ["Doa2", "Doa 2"], ["Doa3", "Doa 3"], ["Temu", "Temu pribadi"], ["Tinjau", "Tinjau langkah"]].forEach(([f, l]) => {
          const b = document.createElement("button"); b.type = "button"; b.className = "gb-chk" + (t[f] === "Y" ? " on" : ""); b.textContent = (t[f] === "Y" ? "✓ " : "○ ") + l;
          b.addEventListener("click", () => { enqueue({ op: "tahap_set", id: a.ID, q, tahun: tahunAktif(), fields: { [f]: t[f] === "Y" ? "" : "Y" } }); drawQs(); }); row.appendChild(b);
        });
        [["Langkah", "Langkah saya", CYC_LANGKAH], ["Menemani", "Gembala menemani", CYC_MENEMANI]].forEach(([f, l, cyc]) => {
          const b = document.createElement("button"); b.type = "button"; b.className = "gb-chk" + (t[f] ? " on" : ""); b.textContent = l + ": " + ICON[t[f] || ""];
          b.addEventListener("click", () => { const nv = cyc[(cyc.indexOf(t[f] || "") + 1) % cyc.length]; enqueue({ op: "tahap_set", id: a.ID, q, tahun: tahunAktif(), fields: { [f]: nv } }); drawQs(); }); row.appendChild(b);
        });
        w.appendChild(row);
      });
    };
    drawQs();
    const drawK = () => {
      const w = $("gbKList"); const ks = S.kunj.filter((k) => k.AnggotaID === a.ID).sort((x, y) => String(y.Tanggal).localeCompare(String(x.Tanggal)));
      w.innerHTML = ks.length ? "" : '<p class="gb-hint">Belum ada kunjungan.</p>';
      ks.forEach((k) => {
        const r = document.createElement("div"); r.className = "gb-krow"; r.textContent = String(k.Tanggal).slice(0, 10) + " · " + k.Jenis + (k.Ket ? " · " + k.Ket : "");
        if (full) { const d = document.createElement("button"); d.type = "button"; d.className = "gb-mini"; d.textContent = "🗑"; d.addEventListener("click", () => { enqueue({ op: "kunjungan_del", kid: k.ID }); drawK(); }); r.appendChild(d); }
        w.appendChild(r);
      });
    };
    drawK();
    $("gbKadd").addEventListener("click", () => { enqueue({ op: "kunjungan_add", id: a.ID, kid: ["K", a.ID, $("gbKtgl").value || today(), $("gbKjenis").value].join("-"), tanggal: $("gbKtgl").value || today(), jenis: $("gbKjenis").value, ket: $("gbKket").value.trim() }); $("gbKket").value = ""; drawK(); });
    $("gbSave").addEventListener("click", () => {
      const data = {}; card.querySelectorAll("[data-f]").forEach((x) => { const f = x.dataset.f; if (String(x.value) !== String(a[f] == null ? "" : a[f])) data[f] = x.value; });
      if (Object.keys(data).length) enqueue({ op: "anggota_set", id: a.ID, data });
      const u = $("gbUtama"); if (u && u.value !== (a.Utama || "")) enqueue({ op: "tetapkan", id: a.ID, gembala: u.value });
      toast("Tersimpan"); close();
    });
  }

  // ---------------- tombol menu ----------------
  function wireBtn() {
    const b = $("gembalaanBtn");
    if (b) b.addEventListener("click", () => { const mm = $("moreMenu"); if (mm) mm.hidden = true; window.showGembalaanPanel(); if (typeof closeSidebarOnMobile === "function") closeSidebarOnMobile(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wireBtn); else wireBtn();
  setInterval(() => {
    const u = (typeof currentUser !== "undefined" && currentUser) || "";
    if (S.owner && S.owner !== u) {
      try { localStorage.removeItem(CACHE_KEY); } catch (e) { /* abaikan */ }
      Object.assign(S, { ready: false, me: null, linked: null, items: [], tahap: {}, kunj: [], akun: [], pw: "" });
      const k = $("gbKartu"); if (k) k.remove();
      $("gembalaanPanel").innerHTML = "";
    }
    S.owner = u;
  }, 1000);
  window.GB_TEST = { S, enqueue, load, flush, renderBody };
})();
