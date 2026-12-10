// ============================================================
//  📮 USULAN REVISI KIDUNG & AYAT  (BARU 22 Nov 2026, permintaan operator)
//
//  Siapa pun yang login boleh MENGUSULKAN perbaikan syair kidung / ayat ke
//  "pusat" (file Google Sheet asli). Usulan TIDAK langsung mengubah apa pun:
//  masuk tab "Revisi_Kidung" (file Kidung) / "Revisi_Ayat" (file Alkitab)
//  berstatus "Menunggu". Administrator memeriksa di panel "📥 Usulan Revisi":
//    - Setujui  -> teks di Sheet ASLI langsung diperbaiki (server:
//                  apps-script/RevisiCode.gs), boleh disunting dulu.
//    - Tolak    -> pilih alasan (Tidak sesuai / Ayatnya tidak sama / ...).
//  Pemohon bisa melihat status usulannya sendiri di panel yang sama
//  ("📮 Usulan Saya").
//
//  Edit Syair di Studio (perbaikan lokal untuk sesi/perangkat itu) TETAP
//  seperti semula; kotak "Kirim juga usulan ke pusat" hanya ditambahkan.
//
//  Modul ini juga memuat TABEL NOMOR ANTAR BAHASA (tab "Kidung_Bahasa"):
//  mis. K700 <-> Inggris 1039 <-> Korea 700 -- dipakai Studio untuk
//  menampilkan tombol pindah ke kidung bahasa lain.
//
//  Memakai global saat DIPANGGIL: Sync, CONFIG, currentUser, isAdministrator,
//  hideAllPanels, closeSidebarOnMobile (js/app.js).
// ============================================================
(function (root) {
  "use strict";

  const MAP_KEY = "kidung_bahasa_v1";
  const MAP_TTL_MS = 6 * 60 * 60 * 1000;

  let sessionPw_ = ""; // hanya di memori, sama seperti js/bible-edit.js
  let mapCache_ = null;

  function h(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const elById_ = (id) => document.getElementById(id);
  const user_ = () => (typeof currentUser !== "undefined" && currentUser) ? currentUser : "";
  function isAdmin_() { return !!user_() && typeof isAdministrator === "function" && (isAdministrator() || (typeof hasPerm === "function" && (hasPerm("kidung") || hasPerm("alkitab")))); } // book238: izin "kidung"/"alkitab" juga boleh memutuskan usulan
  function syncOn_() { return typeof Sync !== "undefined" && typeof Sync.enabled === "function" && Sync.enabled(); }
  function fmtTime_(iso) { try { return iso ? new Date(iso).toLocaleString("id-ID") : ""; } catch (e) { return String(iso || ""); } }

  // ------------------------------------------------------------
  //  Kirim usulan (dipakai Studio & Alkitab)
  // ------------------------------------------------------------
  async function submit(payload) {
    if (!user_()) return { ok: false, error: "Masuk (login) dulu untuk mengirim usulan." };
    if (!syncOn_()) return { ok: false, error: "Server sinkron belum dikonfigurasi (APPS_SCRIPT_URL)." };
    let r = null;
    try {
      r = await Sync._post(Object.assign({ type: "revisi_submit", username: user_() }, payload));
    } catch (e) {
      return { ok: false, error: "Tidak bisa menghubungi server. Periksa sambungan internet lalu coba lagi." };
    }
    if (!r || !r.ok) return { ok: false, error: (r && r.error) || "Server menolak usulan ini." };
    return r;
  }

  // changes: [{ jenis:"bait"|"koor", noBait, koorGroup, orig, proposed }]
  async function submitKidungChanges(meta, changes, reason) {
    let sent = 0, dup = 0;
    const errors = [];
    for (let i = 0; i < changes.length; i++) {
      const c = changes[i];
      const r = await submit({
        kind: "kidung", buku: meta.buku, noKidung: String(meta.noKidung), jenis: c.jenis,
        noBait: c.noBait == null ? "" : String(c.noBait), koorGroup: c.koorGroup || "",
        orig: c.orig, proposed: c.proposed, reason: reason || "",
      });
      if (r.ok) { if (r.duplicate) dup++; else sent++; } else errors.push(r.error);
    }
    return { sent, dup, errors };
  }

  // Tambahan untuk dialog Edit Syair: kotak centang + alasan. Mengembalikan
  // { isOn(), reason() } supaya pemanggil membaca saat tombol Simpan ditekan.
  function buildRequestBox(box, opts) {
    const supported = !!opts.supported;
    const wrap = h("div", "revisi-sendbox");
    const lab = h("label", "revisi-sendbox-check");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.disabled = !supported || !user_();
    lab.appendChild(cb);
    lab.appendChild(document.createTextNode(" 📮 Kirim juga usulan perbaikan ke pusat (menunggu persetujuan administrator)"));
    wrap.appendChild(lab);
    const reason = document.createElement("input");
    reason.type = "text";
    reason.className = "revisi-reason";
    reason.maxLength = 300;
    reason.placeholder = "Alasan / keterangan (mis. typo, beda dengan buku cetak)";
    reason.hidden = true;
    wrap.appendChild(reason);
    cb.addEventListener("change", () => { reason.hidden = !cb.checked; });
    if (!supported) wrap.appendChild(h("p", "simple-dialog-hint", opts.note || "Item ini belum bisa diusulkan ke pusat."));
    else if (!user_()) wrap.appendChild(h("p", "simple-dialog-hint", "Masuk (login) dulu untuk mengirim usulan."));
    else wrap.appendChild(h("p", "simple-dialog-hint", "Hanya teks yang Anda ubah yang dikirim. Sheet asli baru berubah setelah administrator menyetujui."));
    box.appendChild(wrap);
    return { isOn: () => cb.checked && !cb.disabled, reason: () => reason.value.trim() };
  }

  function buildKidungRequestBox(box, meta) {
    const supported = !!(meta && meta.buku && meta.buku !== "Sidang Anak");
    return buildRequestBox(box, { supported, note: "Kidung Anak (modul terpisah) belum bisa diusulkan dari sini." });
  }

  // ------------------------------------------------------------
  //  Panel: administrator = semua usulan; lainnya = usulan sendiri
  // ------------------------------------------------------------
  function panelEl_() {
    let p = elById_("revisiPanel");
    if (!p) {
      p = h("div", "notes-panel bedit-panel revisi-panel");
      p.id = "revisiPanel";
      p.hidden = true;
      const anchor = elById_("bibleEditPanel") || elById_("annoPanel") || elById_("notesPanel");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(p, anchor.nextSibling);
      else document.body.appendChild(p);
    }
    return p;
  }

  const state_ = { status: "Menunggu", kind: "", items: [], reasons: [], admin: false, loading: false, errors: [] };

  async function showPanel() {
    if (!user_()) { alert("Masuk (login) dulu."); return; }
    if (typeof hideAllPanels === "function") hideAllPanels();
    const panel = panelEl_();
    panel.hidden = false;
    state_.status = isAdmin_() ? "Menunggu" : "";
    await reload_();
  }

  async function reload_() {
    const panel = panelEl_();
    state_.loading = true;
    render_(panel);
    let r = null;
    try {
      r = await Sync._get({ type: "revisi_list", username: user_() });
    } catch (e) { r = null; }
    state_.loading = false;
    if (!r || !r.ok) {
      state_.items = []; state_.errors = [(r && r.error) || "Tidak bisa memuat daftar usulan dari server."];
    } else {
      state_.items = r.items || []; state_.admin = !!r.admin; state_.reasons = r.reasons || [];
      state_.errors = (r.errors || []).map((x) => x.kind + ": " + x.error);
    }
    render_(panel);
  }

  function refLabel_(it) {
    if (it.kind === "ayat") return "📖 " + (it.bookName || "Ayat") + " " + it.chapter + ":" + it.verse + " · " + it.lang + (it.part === "Catatan" ? " · 📝 Catatan kaki" : "");
    const part = it.jenis === "koor" ? ("koor" + (it.koorGroup ? " " + it.koorGroup : "")) : ("bait " + it.noBait);
    return "🎵 " + it.buku + " " + it.noKidung + " · " + part;
  }

  // Catatan kaki Recovery Version disimpan sebagai HTML ("<p>(1) ...</p><p>(a) ...</p>").
  // Untuk disunting: satu paragraf = satu blok teks, dipisah BARIS KOSONG; tag kecil di dalam
  // paragraf (mis. tautan <a ...>) dibiarkan apa adanya supaya rujukan silang tidak rusak.
  function noteToEditable(html) {
    let t = String(html || "").trim();
    t = t.replace(/<br\s*\/?>/gi, "\n");
    t = t.replace(/<\/p>\s*<p[^>]*>/gi, "\n\n").replace(/^\s*<p[^>]*>/i, "").replace(/<\/p>\s*$/i, "");
    return t.trim();
  }
  function noteFromEditable(text) {
    return String(text || "").replace(/\r\n?/g, "\n").split(/\n{2,}/)
      .map((p) => p.trim()).filter(Boolean)
      .map((p) => "<p>" + p.replace(/\n/g, "<br>") + "</p>").join("");
  }

  function cleanRaw_(s) {
    return String(s || "").replace(/<FR>\s*<sup>([^<]*)<\/sup>\s*<Fr>/gi, "[[$1]]");
  }

  function render_(panel) {
    panel.innerHTML = "";
    panel.appendChild(h("h2", "", state_.admin || isAdmin_() ? "📥 Usulan Revisi" : "📮 Usulan Saya"));
    panel.appendChild(h("p", "bedit-hint", isAdmin_()
      ? "Usulan perbaikan kidung & ayat dari pengguna. Setujui = teks di Sheet ASLI langsung diperbaiki (boleh disunting dulu). Tolak = pilih alasan. Semua tercatat di tab Revisi_Kidung / Revisi_Ayat."
      : "Daftar usulan perbaikan yang pernah Anda kirim beserta statusnya."));

    const bar = h("div", "revisi-filters");
    const mk = (label, group, value) => {
      const b = h("button", "chip-btn small" + (state_[group] === value ? " primary" : ""), label);
      b.type = "button";
      b.addEventListener("click", () => { state_[group] = value; render_(panel); });
      return b;
    };
    ["Menunggu", "Disetujui", "Ditolak", ""].forEach((s) => bar.appendChild(mk(s || "Semua", "status", s)));
    bar.appendChild(h("span", "revisi-sep", "|"));
    [["Semua jenis", ""], ["🎵 Kidung", "kidung"], ["📖 Ayat", "ayat"]].forEach(([l, v]) => bar.appendChild(mk(l, "kind", v)));
    const rf = h("button", "chip-btn small", "🔄 Muat ulang");
    rf.type = "button";
    rf.addEventListener("click", reload_);
    bar.appendChild(rf);
    panel.appendChild(bar);

    state_.errors.forEach((er) => panel.appendChild(h("p", "bedit-msg", "⚠️ " + er)));
    if (state_.loading) { panel.appendChild(h("p", "media-empty", "Memuat dari server…")); return; }

    const list = state_.items.filter((it) =>
      (!state_.status || it.status === state_.status) && (!state_.kind || it.kind === state_.kind));
    const cnt = {};
    state_.items.forEach((it) => { cnt[it.status] = (cnt[it.status] || 0) + 1; });
    panel.appendChild(h("p", "announcement-meta", "Menunggu: " + (cnt["Menunggu"] || 0) + " · Disetujui: " + (cnt["Disetujui"] || 0) + " · Ditolak: " + (cnt["Ditolak"] || 0)));
    if (!list.length) { panel.appendChild(h("p", "media-empty", "Tidak ada usulan pada filter ini.")); return; }

    const wrap = h("div", "bedit-list");
    list.forEach((it) => wrap.appendChild(card_(it, panel)));
    panel.appendChild(wrap);
  }

  // ------------------------------------------------------------
  //  Perbandingan LAMA vs BARU (BARU 23 Nov 2026): jumlah huruf + penanda warna kuning pada bagian yang beda
  // ------------------------------------------------------------
  function decodeEntities_(t) {
    try { const ta = document.createElement("textarea"); ta.innerHTML = t; return ta.value; } catch (e) { return t; }
  }
  // Teks yang benar-benar terbaca (tanpa tanda [[1a]], tanpa tag HTML).
  function visibleText_(view) {
    let t = String(view || "").replace(/\[\[[^\]\[]{1,12}\]\]/g, "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "");
    t = decodeEntities_(t);
    return t.replace(/\s+/g, " ").trim();
  }
  function countChars_(view) {
    const vis = visibleText_(view);
    return { all: Array.from(vis).length, ns: Array.from(vis.replace(/\s+/g, "")).length };
  }
  function fmtDelta_(d) { return (d > 0 ? "+" : d < 0 ? "−" : "±") + Math.abs(d); }

  const TOKEN_RE_ = /\s+|[\u3400-\u9fff\uf900-\ufaff]|[^\s\u3400-\u9fff\uf900-\ufaff]+/g;
  // Beda per KATA (per huruf untuk Mandarin). Mengembalikan 2 array [{t, ch}] untuk lama & baru.
  function diffTokens_(a, b) {
    const ta = String(a || "").match(TOKEN_RE_) || [], tb = String(b || "").match(TOKEN_RE_) || [];
    let p = 0;
    while (p < ta.length && p < tb.length && ta[p] === tb[p]) p++;
    let ea = ta.length, eb = tb.length;
    while (ea > p && eb > p && ta[ea - 1] === tb[eb - 1]) { ea--; eb--; }
    const ma = ta.slice(p, ea), mb = tb.slice(p, eb);
    const chA = new Array(ma.length).fill(true), chB = new Array(mb.length).fill(true);
    const n = ma.length, m = mb.length;
    if (n && m && n * m <= 4000000) {
      const w = m + 1;
      const dp = new Uint16Array((n + 1) * w);
      for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) {
          dp[i * w + j] = ma[i] === mb[j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
        }
      }
      let i = 0, j = 0;
      while (i < n && j < m) {
        if (ma[i] === mb[j]) { chA[i] = false; chB[j] = false; i++; j++; }
        else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) i++;
        else j++;
      }
    }
    const outA = [], outB = [];
    for (let i = 0; i < p; i++) { outA.push({ t: ta[i], ch: false }); outB.push({ t: tb[i], ch: false }); }
    ma.forEach((t, i) => outA.push({ t, ch: chA[i] }));
    mb.forEach((t, i) => outB.push({ t, ch: chB[i] }));
    for (let i = ea; i < ta.length; i++) outA.push({ t: ta[i], ch: false });
    for (let i = eb; i < tb.length; i++) outB.push({ t: tb[i], ch: false });
    return { a: outA, b: outB };
  }
  function renderMarked_(el, toks) {
    el.textContent = "";
    let buf = "", cur = false;
    const flush = () => {
      if (!buf) return;
      if (cur && buf.trim()) { const sp = h("span", "revisi-mark", buf); el.appendChild(sp); }
      else el.appendChild(document.createTextNode(buf));
      buf = "";
    };
    toks.forEach((tk) => { if (tk.ch !== cur) { flush(); cur = tk.ch; } buf += tk.t; });
    flush();
  }

  function verseOf_(it) {
    if (it.kind !== "ayat" || typeof verseById === "undefined") return null;
    return verseById[it.lang + "_" + it.verseId] || null;
  }
  function editorFromRaw_(raw) { return String(raw || "").replace(/<FR>\s*<sup>([^<]*)<\/sup>\s*<Fr>/gi, "[[$1]]"); }

  // Membangun tampilan perbandingan satu usulan. editable = true -> kotak sunting + pratinjau langsung.
  function buildCompare_(it, editable) {
    const isAyat = it.kind === "ayat";
    const isNote = isAyat && it.part === "Catatan";
    const toView = (x) => (isNote ? noteToEditable(x) : (isAyat ? editorFromRaw_(x) : String(x || "")));
    const oldView = toView(it.orig), newView0 = toView(it.proposed);
    const what = isNote ? "📝 Catatan" : (isAyat ? "📖 Isi ayat" : "🎵 Syair");
    const box = h("div", "revisi-cmp");
    const stats = h("div", "revisi-stats");
    box.appendChild(stats);

    // Konteks bagian yang TIDAK diubah (isi ayat saat catatan diusulkan, dan sebaliknya), dari data Alkitab di aplikasi.
    let ctxLine = null;
    const v = verseOf_(it);
    if (isAyat && v) {
      const BE = typeof BibleEdit !== "undefined" ? BibleEdit.helpers : null;
      const ctxView = isNote ? (BE ? editorFromRaw_(BE.raw(v)) : String(v.text || "")) : noteToEditable(v.note || "");
      const ctxTitle = isNote ? "📖 Isi ayat (tidak diubah)" : "📝 Catatan ayat ini (tidak diubah)";
      if (ctxView) {
        const c = h("div", "revisi-block revisi-ctx");
        c.appendChild(h("div", "revisi-block-title", ctxTitle));
        c.appendChild(h("div", "revisi-text", visibleOrView_(ctxView, isNote)));
        ctxLine = { label: isNote ? "📖 Isi ayat" : "📝 Catatan", n: countChars_(ctxView), el: c };
      }
    }

    const oldBlock = h("div", "revisi-block");
    oldBlock.appendChild(h("div", "revisi-block-title", what + " — LAMA"));
    const oldText = h("div", "revisi-text");
    oldBlock.appendChild(oldText);
    const newBlock = h("div", "revisi-block");
    newBlock.appendChild(h("div", "revisi-block-title", what + " — BARU" + (editable ? " (boleh disunting)" : " (usulan)")));
    let ta = null;
    const newText = h("div", "revisi-text");
    if (editable) {
      ta = document.createElement("textarea");
      ta.className = "bedit-textarea";
      ta.rows = isNote ? 9 : 4;
      ta.value = newView0;
      newBlock.appendChild(ta);
      newBlock.appendChild(h("div", "revisi-block-title revisi-preview-title", "Pratinjau hasil akhir — kuning = beda dari lama"));
    }
    newBlock.appendChild(newText);

    if (isNote) { oldText.style.whiteSpace = "pre-wrap"; newText.style.whiteSpace = "pre-wrap"; }
    const update = () => {
      const nv = ta ? ta.value : newView0;
      const d = diffTokens_(oldView, nv);
      renderMarked_(oldText, d.a);
      renderMarked_(newText, d.b);
      const co = countChars_(oldView), cn = countChars_(nv);
      stats.textContent = "";
      const line = (label, o, nn) => {
        const r = h("div", "revisi-stat");
        r.appendChild(h("strong", "", label + ": "));
        if (nn) {
          r.appendChild(document.createTextNode(o.all + " → " + nn.all + " huruf (" + fmtDelta_(nn.all - o.all) + ")  ·  tanpa spasi " + o.ns + " → " + nn.ns + " (" + fmtDelta_(nn.ns - o.ns) + ")"));
        } else {
          r.appendChild(document.createTextNode(o.all + " huruf (tanpa spasi " + o.ns + ") — tidak diubah"));
        }
        return r;
      };
      if (isNote) {
        if (ctxLine) stats.appendChild(line(ctxLine.label, ctxLine.n, null));
        stats.appendChild(line("📝 Catatan", co, cn));
      } else {
        stats.appendChild(line(what, co, cn));
        if (ctxLine) stats.appendChild(line(ctxLine.label, ctxLine.n, null));
      }
    };
    if (isNote && ctxLine) box.appendChild(ctxLine.el);
    box.appendChild(oldBlock);
    box.appendChild(newBlock);
    if (!isNote && ctxLine) box.appendChild(ctxLine.el);
    if (ta) ta.addEventListener("input", update);
    update();
    return { el: box, textarea: ta };
  }
  function visibleOrView_(view, isNote) { return isNote ? String(view) : String(view); }

  function card_(it, panel) {
    const isNote = it.kind === "ayat" && it.part === "Catatan";
    const row = h("div", "bedit-row revisi-card revisi-" + it.status.toLowerCase());
    row.appendChild(h("div", "result-ref", refLabel_(it)));
    row.appendChild(h("div", "announcement-meta", "Pemohon: " + (it.by || "?") + " · " + fmtTime_(it.at) + " · Status: " + it.status));
    if (it.reason) row.appendChild(h("div", "revisi-reason-shown", "💬 " + it.reason));
    const pendingAdmin = it.status === "Menunggu" && isAdmin_();
    const cmp = buildCompare_(it, pendingAdmin);
    row.appendChild(cmp.el);

    if (pendingAdmin) {
      const ta = cmp.textarea;

      const rejRow = h("div", "revisi-reject");
      const sel = document.createElement("select");
      sel.className = "revisi-select";
      const ph = document.createElement("option");
      ph.value = ""; ph.textContent = "Alasan tolak…";
      sel.appendChild(ph);
      (state_.reasons.length ? state_.reasons : ["Tidak sesuai", "Ayatnya tidak sama", "Lainnya (lihat catatan)"]).forEach((r) => {
        const o = document.createElement("option"); o.value = r; o.textContent = r; sel.appendChild(o);
      });
      const note = document.createElement("input");
      note.type = "text"; note.className = "revisi-reason"; note.maxLength = 300; note.placeholder = "Catatan admin (opsional)";
      rejRow.appendChild(sel); rejRow.appendChild(note);
      row.appendChild(rejRow);

      const msg = h("div", "bedit-msg"); msg.setAttribute("role", "status");
      row.appendChild(msg);
      const acts = h("div", "bedit-row-actions");
      const ok = h("button", "chip-btn small primary", "✅ Setujui & terapkan");
      const no = h("button", "chip-btn small", "❌ Tolak");
      ok.type = "button"; no.type = "button";
      acts.appendChild(ok); acts.appendChild(no);
      row.appendChild(acts);

      const decide = async (decision) => {
        const pw = sessionPw_ || window.prompt("Password administrator Anda (untuk konfirmasi):") || "";
        if (!pw) { msg.textContent = "Password diperlukan."; return; }
        if (decision === "reject" && !sel.value) { msg.textContent = "Pilih alasan penolakan dulu."; return; }
        ok.disabled = no.disabled = true;
        msg.textContent = decision === "approve" ? "Menerapkan ke Sheet asli… (Alkitab besar bisa 10-30 detik)" : "Menyimpan…";
        let r = null;
        try {
          r = await Sync._post({
            type: "revisi_decide", username: user_(), password: pw, kind: it.kind, id: it.id, decision,
            finalText: decision === "approve"
              ? (isNote ? noteFromEditable(ta.value) : ta.value.replace(/\[\[([^\]\[]{1,12})\]\]/g, it.kind === "ayat" ? "<FR><sup>$1</sup><Fr>" : "[[$1]]"))
              : "",
            rejectReason: sel.value, adminNote: note.value.trim(),
          });
        } catch (e) { r = null; }
        ok.disabled = no.disabled = false;
        if (!r || !r.ok) {
          if (r && /password/i.test(String(r.error || ""))) sessionPw_ = "";
          msg.textContent = (r && r.error) || "Tidak bisa menghubungi server.";
          return;
        }
        sessionPw_ = pw;
        Object.assign(it, { status: r.status, decidedBy: user_(), decidedAt: new Date().toISOString(), rejectReason: sel.value, applied: r.message || "" });
        if (decision === "approve") it.proposed = isNote ? noteFromEditable(ta.value) : ta.value;
        render_(panel);
      };
      ok.addEventListener("click", () => decide("approve"));
      no.addEventListener("click", () => decide("reject"));
    } else {
      if (it.status !== "Menunggu") {
        let t = (it.status === "Disetujui" ? "✅ Disetujui" : "❌ Ditolak") + " oleh " + (it.decidedBy || "?") + " · " + fmtTime_(it.decidedAt);
        if (it.rejectReason) t += " · Alasan: " + it.rejectReason;
        row.appendChild(h("div", "announcement-meta", t));
        if (it.adminNote) row.appendChild(h("div", "revisi-reason-shown", "📝 " + it.adminNote));
      } else {
        row.appendChild(h("div", "announcement-meta", "⏳ Menunggu persetujuan administrator."));
      }
    }
    return row;
  }

  // ------------------------------------------------------------
  //  Tabel nomor antar bahasa (tab Kidung_Bahasa)
  // ------------------------------------------------------------
  function loadMapLocal_() {
    if (mapCache_) return mapCache_;
    try { mapCache_ = JSON.parse(localStorage.getItem(MAP_KEY) || "null"); } catch (e) { mapCache_ = null; }
    if (!mapCache_ || !Array.isArray(mapCache_.rows)) mapCache_ = { rows: [], at: 0 };
    return mapCache_;
  }

  async function refreshMap(force) {
    const c = loadMapLocal_();
    if (!force && c.rows.length && Date.now() - c.at < MAP_TTL_MS) return c.rows;
    if (!syncOn_()) return c.rows;
    let r = null;
    try { r = await Sync._get({ type: "kidung_bahasa" }); } catch (e) { r = null; }
    if (r && r.ok && Array.isArray(r.rows)) {
      mapCache_ = { rows: r.rows, at: Date.now() };
      try { localStorage.setItem(MAP_KEY, JSON.stringify(mapCache_)); } catch (e) { /* penyimpanan penuh */ }
    }
    return loadMapLocal_().rows;
  }

  function stripZero_(s) { const n = parseInt(String(s || "").replace(/\D/g, ""), 10); return Number.isFinite(n) ? String(n) : ""; }

  // Kidung {buku, no} -> daftar tautan bahasa lain:
  // [{ label:"🇬🇧 Inggris 1039", buku:"Inggris", no:"1039" }, ...]
  function linksFor(buku, no, rows) {
    const list = rows || loadMapLocal_().rows;
    const KR = root.KidungRef;
    if (!KR || !list.length) return [];
    const wantBuku = KR.bukuLooseKey(KR.normBuku(buku));
    const wantNo = stripZero_(no);
    const out = [];
    const seen = new Set();
    const add = (label, b, n) => { const k = b + "|" + n; if (seen.has(k)) return; seen.add(k); out.push({ label, buku: b, no: n }); };
    list.forEach((r) => {
      const t = KR.parseToken(r.ind);
      const indMatch = t && t.kind === "kidung" && KR.bukuLooseKey(t.buku) === wantBuku && t.no === wantNo;
      const engMatch = wantBuku === KR.bukuLooseKey("Inggris") && stripZero_(r.eng) === wantNo;
      const korMatch = wantBuku === KR.bukuLooseKey("Korea") && stripZero_(r.kor) === wantNo;
      const chiMatch = wantBuku === KR.bukuLooseKey("Mandarin") && stripZero_(r.chi) === wantNo;
      if (!indMatch && !engMatch && !korMatch && !chiMatch) return;
      if (t && t.kind === "kidung" && !indMatch) add("🇮🇩 " + t.label, t.buku, t.no);
      if (r.eng && !engMatch) add("🇬🇧 Inggris " + r.eng, "Inggris", stripZero_(r.eng));
      if (r.kor && !korMatch) add("🇰🇷 Korea " + r.kor, "Korea", stripZero_(r.kor));
      if (r.chi && !chiMatch) add("🇨🇳 Mandarin " + r.chi, "Mandarin", stripZero_(r.chi));
    });
    return out;
  }

  // Mengisi `container` dengan tombol-tombol; onOpen(buku, no) dipanggil saat ditekan.
  async function renderLanguageLinks(container, buku, no, onOpen) {
    if (!container) return;
    container.innerHTML = "";
    container.hidden = true;
    let rows = loadMapLocal_().rows;
    if (!rows.length) rows = await refreshMap(false).catch(() => []);
    else refreshMap(false).catch(() => {});
    const links = linksFor(buku, no, rows);
    if (!links.length) return;
    container.appendChild(h("span", "revisi-lang-label", "Bahasa lain:"));
    links.forEach((l) => {
      const b = h("button", "chip-btn small", l.label);
      b.type = "button";
      b.title = "Buka " + l.buku + " No. " + l.no;
      b.addEventListener("click", () => onOpen(l.buku, l.no));
      container.appendChild(b);
    });
    container.hidden = false;
  }

  function init() {
    const btn = elById_("revisiMenuBtn");
    if (btn) {
      btn.addEventListener("click", () => {
        const mm = elById_("moreMenu");
        if (mm) mm.hidden = true;
        showPanel();
        if (typeof closeSidebarOnMobile === "function") closeSidebarOnMobile();
      });
    }
    syncMenuLabel();
  }

  // Dipanggil updateLevelGatedMenus() (js/app.js): tampil untuk semua yang login, teks beda utk admin.
  function syncMenuLabel() {
    const btn = elById_("revisiMenuBtn");
    if (!btn) return;
    const loggedIn = !!user_() && !(typeof Guest !== "undefined" && Guest.isGuest && Guest.isGuest());
    btn.hidden = !loggedIn;
    btn.textContent = isAdmin_() ? "📥 Usulan Revisi" : "📮 Usulan Saya";
  }

  const api = {
    init, syncMenuLabel, showPanel, noteToEditable, noteFromEditable, submit, submitKidungChanges, buildKidungRequestBox, buildRequestBox,
    refreshMap, linksFor, renderLanguageLinks,
    _test: { linksFor, reset() { mapCache_ = null; sessionPw_ = ""; }, setMap(rows) { mapCache_ = { rows, at: Date.now() }; } },
  };
  root.Revisi = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
