// book311: peta Indonesia terang, panah besar, label bisa digeser, cari kabupaten/kota.
window.PetaKota = (() => {
  const st = document.createElement("style");
  st.textContent = `.kosong .leaflet-container,.petamini{background:#bfe8ff!important}.petamini{height:420px;border:2px solid #e8692c;border-radius:8px;margin:6px 0;isolation:isolate}
.tnd b{cursor:grab;touch-action:none;user-select:none;z-index:2}.tnd b.bebas{background:#b0128f;border-color:#fff}
.tnd svg.besar{left:-60px;top:-150px;width:120px;height:150px}.tnd .garis{position:absolute;left:0;top:0;height:4px;background:#1c2352;border:1px solid #fff;transform-origin:0 50%}
.petamini .tnd b{font-size:16px;padding:3px 8px}.petamini .tnd svg.besar{left:-32px;top:-80px;width:64px;height:80px}`;
  document.head.append(st);
  const lapis = new Map();
  const dasar = map => { if (!lapis.has(map)) lapis.set(map, L.geoJSON(GEO_ID, { interactive:false, style:f => f.properties.id ? { color:"#14532d", weight:3.5, fillColor:"#ffe58a", fillOpacity:1 } : { color:"#6b7280", weight:2, fillColor:"#f3f4f6", fillOpacity:1 } })); return lapis.get(map); };
  const panah = '<svg class="besar" viewBox="-10 -10 80 100"><path id="p" d="M19 2H41V40H58L30 76L2 40H19Z" fill="#ff1f12" stroke="#fff" stroke-width="17" stroke-linejoin="round"/><path d="M19 2H41V40H58L30 76L2 40H19Z" fill="#ff1f12" stroke="#ffd400" stroke-width="9" stroke-linejoin="round"/></svg>';

  // Penanda + label. geser = posisi label sebagai pecahan ukuran peta, sama di panel dan Layar 2.
  function penanda(map, t, model, simpan) {
    const d = document.createElement("div"); d.className = "tnd";
    const garis = document.createElement("span"), b = document.createElement("b"); garis.className = "garis"; b.textContent = t.nama; if (t.bebas) b.className = "bebas";
    d.append(garis, b); d.insertAdjacentHTML("beforeend", (model === "panah" ? panah : "") + "<i></i>");
    const mini = map.getContainer().classList.contains("petamini");
    const tinggi = model === "panah" ? (mini ? 100 : 180) : 22;
    let g = t.geser || [0, 0];
    const atur = () => { const s = map.getSize(), x = g[0] * s.x, y = g[1] * s.y; b.style.bottom = tinggi - y + "px"; b.style.left = x + "px";
      const ay = y - tinggi - 15; garis.style.display = t.geser || x || y ? "" : "none"; garis.style.width = Math.hypot(x, ay) + "px"; garis.style.transform = `rotate(${Math.atan2(ay, x)}rad)`; };
    atur();
    L.DomEvent.disableClickPropagation(b);
    b.onpointerdown = e => {
      e.stopPropagation(); e.preventDefault(); b.setPointerCapture(e.pointerId); map.dragging.disable();
      const s = map.getSize(), mulai = [e.clientX, e.clientY], lama = g;
      b.onpointermove = m => { g = [lama[0] + (m.clientX - mulai[0]) / s.x, lama[1] + (m.clientY - mulai[1]) / s.y]; atur(); };
      b.onpointerup = b.onpointercancel = () => { b.onpointermove = null; map.dragging.enable(); simpan({ ...t, geser:g }); };
    };
    return L.marker([t.lat, t.lng], { icon:L.divIcon({ className:"", iconSize:[0, 0], html:d }) }).addTo(map);
  }
  function namaDi(ll) {
    let h; KABKOTA.forEach(k => { const j = L.latLng(k[1], k[2]).distanceTo(ll); if (!h || j < h.j) h = { n:k[0], j }; });
    return h.j < 20000 ? h.n : h.j < 150000 ? "Dekat " + h.n : "Lokasi pilihan";
  }
  const titik = (ll, lama) => ({ lat:ll.lat, lng:ll.lng, bebas:!!(lama && lama.bebas), nama:lama && lama.bebas ? lama.nama : namaDi(ll) });

  // Kotak cari + peta mini di panel.
  function panel(induk, ambil, pilih) {
    const wadah = document.createElement("div"), cari = document.createElement("input"), hasil = document.createElement("div"), el = document.createElement("div");
    cari.placeholder = "🔎 Cari kabupaten/kota, atau tulis nama sendiri"; cari.style.cssText = "width:100%;box-sizing:border-box;padding:8px;font:inherit";
    el.className = "petamini"; wadah.append(cari, hasil, el); induk.append(wadah);
    let map, tanda;
    const siap = () => { if (map || !el.offsetWidth) return; map = L.map(el, { attributionControl:false }).setView([-2.5, 118], 3); dasar(map).addTo(map); map.on("click", e => pilih(titik(e.latlng, ambil().t))); };
    function gambar() {
      siap(); if (!map) return; map.invalidateSize();
      if (tanda) map.removeLayer(tanda); const { t, model } = ambil(); tanda = t && penanda(map, t, model, pilih);
    }
    const tombol = (teks, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = teks; b.onclick = () => { fn(); hasil.replaceChildren(); cari.value = ""; }; hasil.append(b); };
    const taruh = t => { pilih(t); if (map) map.setView([t.lat, t.lng], 6); };
    cari.oninput = () => {
      const q = cari.value.trim(), kecil = q.toLowerCase(); hasil.replaceChildren(); if (q.length < 2) return;
      const cocok = KABKOTA.filter(k => k[0].toLowerCase().includes(kecil)).slice(0, 8);
      cocok.forEach(k => tombol("📍 " + k[0], () => taruh({ nama:k[0], lat:k[1], lng:k[2] })));
      if (!cocok.some(k => k[0].toLowerCase() === kecil)) tombol(`✏️ Pakai tulisan "${q}" (lalu ketuk peta untuk letaknya)`, () => { const c = map ? map.getCenter() : { lat:-2.5, lng:118 }; taruh({ nama:q, lat:c.lat, lng:c.lng, bebas:true }); });
    };
    cari.onkeydown = e => { if (e.key === "Enter" && hasil.firstChild) hasil.firstChild.click(); };
    return { gambar, tampil:v => { wadah.style.display = v ? "" : "none"; if (v) setTimeout(gambar, 50); } };
  }
  return { dasar, penanda, titik, panel };
})();
