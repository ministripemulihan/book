def sub(f,a,b):
    t=open(f,encoding='utf-8',newline='').read(); assert a in t,(f,a); open(f,'w',encoding='utf-8',newline='').write(t.replace(a,b,1))
f='sppn/peta-sppn.html'; k='sppn/peta-kota.js'
sub(f,'<script src="peta-kota.js?v=1"></script>','<script src="data-penduduk.js?v=1"></script><script src="peta-kota.js?v=2"></script>')
sub(f,'    if (!t || panel || !kosong) return;','    PetaKota.kartu(!panel && kosong ? t : null);\n    if (!t || panel || !kosong) return;')
sub(f,'if (d.hapusTanda) tunjuk(null);','''if (d.hapusTanda) tunjuk(null);
    if ("zoomKota" in d && !panel && kosong) { if (!d.zoomKota) terapkan(); else map.setView(tanda ? [tanda.lat, tanda.lng] : map.getCenter(), map.getZoom() + d.zoomKota); }''')
sub(f,'  function label() {\n','''  const zoomPanel = document.createElement("div"); kotak.append(zoomPanel);
  if (panel) PetaKota.tombolZoom(zoomPanel, d => { if (!kosong) tayang({ kosong:true }); kirim(d); });
  else { const z = document.createElement("div"); z.id = "zoomKota"; document.body.append(z); PetaKota.tombolZoom(z, kirim); }
  function label() {
    zoomPanel.style.display = golongan === "kota" || golongan === "distrik" ? "" : "none";
''')
# kartu kota biasa memakai angka bersumber
sub(f,'  const info = [k.luas &&','  const dk = PetaKota.data(k.nama);\n  const info = dk ? dk.baris.slice(0, 2) : [k.luas &&')
sub(f,'(info.length ? `<div class="sub">Luas & penduduk: angka perkiraan</div>` : "")','(info.length ? `<div class="sub">${dk ? dk.sumber : "Luas & penduduk: angka perkiraan"}</div>` : "")')
sub(k,'tanda = t && penanda(map, t, model, pilih);','tanda = t && penanda(map, t, model, pilih); PetaKota.kartu(t, wadah);')
sub('index.html','peta-sppn.html?panel&v=32','peta-sppn.html?panel&v=33')
sub('sw.js','"book-vp-shell-v239"','"book-vp-shell-v240"')
