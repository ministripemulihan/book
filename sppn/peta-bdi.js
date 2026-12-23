// book310: Peta BDI kosongan (utuh) + penunjuk + zoom. Memakai tempat, kamar, posisi, panel dari peta-sppn.html.
(() => {
  const W = 904, H = 1280, awal = { buka:false, z:1, cx:W/2, cy:H/2, pt:null, jenis:"panah" };
  let s = { ...awal };
  const bc = window.BroadcastChannel ? new BroadcastChannel("peta-bdi") : null;
  const el = (tag, cls, teks) => { const e = document.createElement(tag); if (cls) e.className = cls; if (teks) e.textContent = teks; return e; };
  const css = el("style"); css.textContent = `
.bdi{position:relative;overflow:hidden;background:#8e9096;touch-action:none;cursor:crosshair;user-select:none}
.bdi.penuh{position:fixed;inset:0;z-index:1500}
.bdi.kecil{height:420px;margin:6px 0;border:2px solid #e8692c;border-radius:8px}
.bdi[hidden],.bdi-alat[hidden]{display:none}
.bdi>img{position:absolute;left:0;top:0;width:904px;height:1280px;max-width:none;transform-origin:0 0;pointer-events:none}
.bdi-p{position:absolute;width:0;height:0;pointer-events:none}
.bdi-p.titik:before{content:"";position:absolute;left:-14px;top:-14px;width:20px;height:20px;border-radius:50%;background:#e01e1e;border:4px solid #fff;box-shadow:0 0 12px #000}
.bdi-p.panah:before{content:"";position:absolute;left:-60px;top:-140px;width:120px;height:150px;background:url("%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-10 -10 80 100'%3E%3Cpath d='M19 2H41V40H58L30 76L2 40H19Z' fill='none' stroke='white' stroke-width='17' stroke-linejoin='round'/%3E%3Cpath d='M19 2H41V40H58L30 76L2 40H19Z' fill='%23ff1f12' stroke='%23ffd400' stroke-width='9' stroke-linejoin='round'/%3E%3C/svg%3E") center/contain no-repeat;animation:bdi-turun .8s ease-in-out infinite alternate}
.bdi.kecil .bdi-p.panah{transform:scale(.6)}
@keyframes bdi-turun{from{transform:translateY(-22px)}to{transform:translateY(0)}}
.bdi-info{position:absolute;left:8px;right:8px;bottom:8px;margin:auto;width:fit-content;max-width:90%;background:#fff;color:#111;padding:6px 14px;border-radius:8px;font-weight:800;font-size:clamp(14px,2.4vw,30px);box-shadow:0 2px 12px #0008}
.bdi.kecil .bdi-info{font-size:14px}.bdi-info:empty{display:none}
.bdi-zoom{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px}
.bdi-zoom button{font:800 18px system-ui;min-width:44px;height:40px;border:0;border-radius:8px;background:#fff;color:#111;cursor:pointer}
.bdi-alat{display:flex;gap:6px;flex-wrap:wrap}.bdi-alat button.on{background:#e8692c;color:#fff}`;
  document.head.append(css);

  const kotak = el("div", "bdi " + (panel ? "kecil" : "penuh")), img = el("img"), pin = el("div", "bdi-p"), info = el("div", "bdi-info"), zoomBox = el("div", "bdi-zoom");
  img.src = "peta-immanuel.jpg"; img.alt = "Denah Bukit Doa Immanuel";
  kotak.append(img, pin, info, zoomBox); kotak.hidden = true;

  // Nama tempat terdekat: tempat bernama + blok kamar.
  function terdekat([x, y]) {
    const daftar = tempat.map(t => [t.nama, posisi(t.kode)]), blok = new Map();
    kamar.forEach(k => { const p = posisi(k.kode); if (p) { const n = "Blok " + k.kode.replace(/[0-9]+$/, ""); if (!blok.has(n + p)) blok.set(n + p, [n + " (kamar)", p]); } });
    let hasil = null;
    daftar.concat([...blok.values()]).forEach(([n, p]) => { if (!p) return; const d = Math.hypot(p[0] - x, p[1] - y); if (!hasil || d < hasil.d) hasil = { n, d }; });
    if (!hasil || hasil.d > 180) return "Belum ada tempat bernama di dekat titik ini";
    return (hasil.d <= 25 ? "📍 Di: " : "📍 Paling dekat: ") + hasil.n;
  }
  const skala = () => Math.min(kotak.clientWidth / W, kotak.clientHeight / H) * s.z;
  function gambar() {
    kotak.hidden = !s.buka; if (alatBdi) alatBdi.hidden = !s.buka;
    if (tombolBuka) { tombolBuka.textContent = s.buka ? "✖ Tutup peta BDI kosongan" : "🗺️ Peta BDI kosongan (utuh)"; jenisBtn.forEach(b => b.classList.toggle("on", b.dataset.j === s.jenis)); }
    if (!s.buka) return;
    const k = skala(), tx = kotak.clientWidth / 2 - s.cx * k, ty = kotak.clientHeight / 2 - s.cy * k;
    img.style.transform = `translate(${tx}px,${ty}px) scale(${k})`;
    pin.hidden = !s.pt; pin.className = "bdi-p " + s.jenis;
    if (s.pt) { pin.style.left = tx + s.pt[0] * k + "px"; pin.style.top = ty + s.pt[1] * k + "px"; }
    info.textContent = s.pt ? terdekat(s.pt) : "";
  }
  function ubah(baru) { s = { ...s, ...baru }; gambar(); bc && bc.postMessage({ s }); }
  const batas = (v, max) => Math.max(0, Math.min(max, v));
  const zoom = f => { const z = Math.max(1, Math.min(8, s.z * f)); ubah(z === 1 ? { z, cx:W/2, cy:H/2 } : { z }); };
  const tombol = (teks, fn, induk) => { const b = el("button", "", teks); b.type = "button"; b.onclick = fn; induk.append(b); return b; };
  tombol("+", () => zoom(1.4), zoomBox).title = "Zoom in"; tombol("−", () => zoom(1 / 1.4), zoomBox).title = "Zoom out";
  tombol("Utuh", () => ubah({ z:1, cx:W/2, cy:H/2 }), zoomBox);
  zoomBox.onpointerdown = e => e.stopPropagation();

  // Ketuk = taruh penunjuk, seret = geser, cubit/roda = zoom.
  const jari = new Map(); let gerak = 0, jarak = 0;
  kotak.onpointerdown = e => { kotak.setPointerCapture(e.pointerId); if (!jari.size) gerak = 0; jari.set(e.pointerId, [e.clientX, e.clientY]); jarak = 0; };
  kotak.onpointermove = e => {
    const lama = jari.get(e.pointerId); if (!lama) return;
    const dx = e.clientX - lama[0], dy = e.clientY - lama[1]; jari.set(e.pointerId, [e.clientX, e.clientY]); gerak += Math.abs(dx) + Math.abs(dy);
    if (jari.size === 2) { const [a, b] = [...jari.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (jarak) zoom(d / jarak); jarak = d; gerak = 99; }
    else if (gerak > 6 && s.z > 1) ubah({ cx:batas(s.cx - dx / skala(), W), cy:batas(s.cy - dy / skala(), H) });
  };
  kotak.onpointerup = e => {
    if (!jari.delete(e.pointerId) || jari.size || gerak > 6) return;
    const r = img.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    if (x >= 0 && x <= W && y >= 0 && y <= H) ubah({ pt:[Math.round(x), Math.round(y)] });
  };
  kotak.onpointercancel = e => jari.delete(e.pointerId);
  kotak.addEventListener("wheel", e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive:false });

  let tombolBuka = null, alatBdi = null, jenisBtn = [];
  const induk = panel && document.getElementById("alat");
  if (induk) {
    const bungkus = el("div"); bungkus.style.gridColumn = "1/-1"; bungkus.style.width = "100%";
    tombolBuka = tombol("", () => ubah(s.buka ? { buka:false } : { ...awal, buka:true, jenis:s.jenis }), bungkus);
    tombolBuka.style.width = "100%";
    alatBdi = el("div", "bdi-alat");
    jenisBtn = [["panah", "⬇️ Panah bergerak"], ["titik", "🔴 Titik diam"]].map(([j, t]) => { const b = tombol(t, () => ubah({ jenis:j }), alatBdi); b.dataset.j = j; return b; });
    tombol("🧹 Hapus penunjuk", () => ubah({ pt:null }), alatBdi);
    bungkus.append(alatBdi, kotak); induk.prepend(bungkus);
  } else document.body.append(kotak);

  // Memilih kota/kamar/tempat lain menutup peta kosongan.
  const asli = jalankan;
  jalankan = d => { if (s.buka && ("i" in d || "siap" in d || d.denah)) { s.buka = false; gambar(); } asli(d); };
  if (bc) bc.onmessage = e => { if (e.data.minta) { if (panel && s.buka) bc.postMessage({ s }); return; } s = e.data.s; gambar(); };
  addEventListener("resize", gambar);
  gambar(); if (bc && !panel) bc.postMessage({ minta:1 });
})();
