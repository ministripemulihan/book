// Tambahan Studio: 📖 ambil isi KHI, 👁️ pratinjau, ✂️ pecah slide.
window.KhiPecah = (() => {
  const mk = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); e.append(...kids); return e; };
  const btn = (t, fn) => mk("button", { type: "button", className: "chip-btn small", textContent: t, onclick: fn });
  const BOX = "white-space:pre-wrap;border:1px solid #888;border-radius:8px;padding:8px;margin:6px 0;max-height:30vh;overflow:auto";
  function dialog(title) {
    const body = mk("div"), wrap = mk("div", { style: "position:fixed;inset:0;z-index:1400;background:#0009;display:flex;align-items:center;justify-content:center" });
    const card = mk("div", { style: "background:#fff;color:#111;width:min(720px,94vw);max-height:90vh;overflow:auto;border-radius:12px;padding:14px" },
      mk("h3", { textContent: title }), body, btn("✖ Tutup", () => wrap.remove()));
    wrap.append(card); document.body.append(wrap);
    return body;
  }
  // Potong per paragraf, lalu per kalimat, lalu per kata, maksimal `max` huruf per slide.
  function split(text, max) {
    const out = []; let cur = "";
    const push = () => { if (cur.trim()) out.push(cur.trim()); cur = ""; };
    String(text || "").split(/\n+/).forEach((par) => {
      (par.match(/[^.!?;。！？]+[.!?;。！？"”')]*\s*|[.!?;。！？]+\s*/g) || []).forEach((s) => {
        (s.length > max ? s.split(/(?<=\s)/) : [s]).forEach((w) => { if (cur.length + w.length > max) push(); cur += w; });
      });
      if (cur.length > max * 0.6) push(); else if (cur) cur += "\n";
    });
    push(); return out;
  }
  const bodyOf = (it) => String(it.textOverride || (typeof collectionItemBodyText === "function" ? collectionItemBodyText(it) : it.text) || "");
  const canSplit = (it) => !!it && (["text", "announcement", "verse"].includes(it.type) || (it.type === "kidung" && (it.bait || []).length === 1));
  // Editor slide: pisahkan antar slide dengan baris berisi ---
  function editor(body, text, onChange) {
    const max = mk("input", { type: "number", value: 280, min: 60, step: 20, style: "width:80px" });
    const area = mk("textarea", { rows: 8, style: "width:100%" }), view = mk("div");
    const parts = () => area.value.split(/^\s*---\s*$/m).map((s) => s.trim()).filter(Boolean);
    const draw = () => { view.replaceChildren(...parts().map((p, i) => mk("div", { style: BOX }, mk("b", { textContent: "Slide " + (i + 1) + "\n" }), p, mk("div", null, ...(onChange ? onChange(p) : []))))); };
    const reset = (t) => { text = t; area.value = split(t, Math.max(60, +max.value || 280)).join("\n---\n"); draw(); };
    max.onchange = () => reset(text); area.oninput = draw;
    body.append(mk("div", null, "Maks. huruf per slide: ", max, " (baris --- = batas slide)"), area, view);
    reset(text);
    return { parts, reset };
  }
  function preview(text, onShow) {
    const body = dialog("👁️ Pratinjau (belum tayang)");
    body.append(mk("div", { style: BOX, textContent: text || "(gambar/video: tidak ada teks)" }), btn("▶️ Tampilkan", onShow));
  }
  function openSplit(username, colId, index, done) {
    const it = loadCollections(username)[colId].items[index];
    const body = dialog("✂️ Pecah slide (item asli tetap ada)");
    const src = it.type === "kidung" ? it.bait[0].teks : bodyOf(it);
    const ed = editor(body, src);
    body.append(btn("➕ Simpan sebagai slide baru", () => {
      const parts = ed.parts();
      // Disisipkan dari belakang supaya urutannya benar, tepat sesudah item asli.
      parts.slice().reverse().forEach((p) => {
        const ni = duplicateItemInCollection(username, colId, index);
        const all = loadCollections(username), col = all[colId], c = col.items[ni];
        if (c.type === "kidung") c.bait[0].teks = p;
        else if (c.type === "verse") { c.textOverride = p; c.textOverrideSrc = p; }
        else c.text = p;
        col.updatedAt = new Date().toISOString();
        saveCollections(username, all); _pushCollectionRemote(username, colId, col);
      });
      body.closest("div[style*='fixed']").remove(); done();
    }));
  }
  // ✏️ Edit Teks Bebas (mis. salah ketik dari KHI). Tidak mengubah Google Sheet, tidak langsung tayang.
  function openEdit(username, colId, index, done) {
    const body = dialog("✏️ Edit teks");
    const area = mk("textarea", { rows: 12, style: "width:100%", value: loadCollections(username)[colId].items[index].text || "" });
    body.append(area, btn("💾 Simpan perubahan", () => {
      const all = loadCollections(username), col = all[colId], t = area.value.trim();
      if (!t || !col || !col.items[index]) return;
      col.items[index].text = t;
      col.updatedAt = new Date().toISOString();
      saveCollections(username, all); _pushCollectionRemote(username, colId, col);
      body.closest("div[style*='fixed']").remove(); done();
    }));
  }
  function openKhi() {
    const body = dialog("📖 Ambil dari Google Sheet KHI");
    const data = window.KHI && KHI._getData();
    if (!data || !data.kategori) { body.append("Data KHI belum termuat. Buka halaman depan saat online, lalu coba lagi."); return; }
    const cats = data.kategori.filter((k) => (data.data[k.kode] || []).length);
    const cat = mk("select", null, ...cats.map((k) => new Option((k.ikon || "") + " " + (k.nama || k.kode), k.kode)));
    const item = mk("select", { style: "width:100%;margin:6px 0" });
    const fields = [["judul", "Judul", false], ["kutipan", "Kutipan / ayat", true], ["isi", "Isi lengkap", false], ["referensi", "Referensi", true], ["sumber", "Sumber", false]];
    const checks = fields.map(([key, label, on]) => ({ key, box: mk("input", { type: "checkbox", checked: on }), label }));
    body.append(cat, item, mk("div", null, ...checks.map((c) => mk("label", { style: "margin-right:12px" }, c.box, " " + c.label))));
    const list = () => data.data[cat.value] || [];
    const compose = () => { const it = list()[item.value] || {}; return checks.filter((c) => c.box.checked && it[c.key]).map((c) => it[c.key]).join("\n\n"); };
    const show = (p) => { Presentation.sendFreeText(p, "center"); window.PSCore.renderStudioPreview({ type: "text", text: p }); };
    const ed = editor(body, "", (p) => [btn("▶️ Tampilkan", () => show(p))]);
    const fill = () => {
      item.replaceChildren(...list().map((it, i) => new Option([it.tanggal, it.no, it.judul || String(it.kutipan || it.isi || "").slice(0, 60)].filter(Boolean).join(" · "), i)));
      const k = cats.find((x) => x.kode === cat.value), today = KHI.pick(k, KHI.wibNow().date);
      const idx = today ? list().indexOf(today.list[today.idx]) : -1;
      if (idx >= 0) item.value = idx;
      ed.reset(compose());
    };
    cat.onchange = fill; item.onchange = () => ed.reset(compose());
    checks.forEach((c) => { c.box.onchange = () => ed.reset(compose()); });
    body.append(btn("➕ Daftar semua slide ke Kumpulan", () => {
      const sel = document.getElementById("psCollectionSelect");
      const col = sel && loadCollections(currentUser)[sel.value];
      const name = col ? col.name : prompt("Nama Kumpulan Ayat:");
      if (!name) return;
      const parts = ed.parts();
      parts.forEach((p) => addTextToCollection(currentUser, name, p));
      if (sel) sel.dispatchEvent(new Event("change"));
      alert(parts.length + " slide masuk ke " + name);
    }));
    if (cats.length) fill(); else body.append("Belum ada isi.");
  }
  document.addEventListener("DOMContentLoaded", () => {
    const at = document.getElementById("psCollectionNewBtn");
    if (!at) return;
    at.after(btn("📖 Ambil dari KHI", openKhi));
    // Rata teks: 3 tombol di bar atas; klik tombol yang menyala = kembali ke bawaan.
    const box = document.getElementById("psHAlign");
    if (!box) return;
    let now = ""; try { now = localStorage.getItem("ps_rata_v1") || ""; } catch (e) {}
    const mark = () => box.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.align === now)));
    box.querySelectorAll("button").forEach((x) => { x.onclick = () => {
      now = now === x.dataset.align ? "" : x.dataset.align;
      try { localStorage.setItem("ps_rata_v1", now); } catch (e) {}
      window.PSCore.saveAndSendTheme({ textAlign: now }); mark();
    }; });
    mark();
  });
  return { split, canSplit, bodyOf, preview, openSplit, openEdit, openKhi };
})();
