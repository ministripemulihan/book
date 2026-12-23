import re
def sub(f,a,b):
    t=open(f,encoding='utf-8',newline='').read(); assert a in t,(f,a); open(f,'w',encoding='utf-8',newline='').write(t.replace(a,b,1))
f='sppn/peta-sppn.html'
sub(f,'leaflet.min.js"></script>','leaflet.min.js"></script>\n<script src="data-indonesia.js?v=1"></script><script src="peta-kota.js?v=1"></script>')
t=open(f,encoding='utf-8',newline='').read()
a=t.index('  function tunjuk(t) {'); b=t.index('  function terapkan() {',a)
t=t[:a]+'''  let mini = null;
  function tunjuk(t) {
    tanda = t; tulis("peta_tanda", t); if (penanda) { map.removeLayer(penanda); penanda = null; }
    if (mini) mini.gambar();
    if (!t || panel || !kosong) return;
    penanda = PetaKota.penanda(map, t, model, baru => kirim({ tanda:baru }));
  }
'''+t[b:]
open(f,'w',encoding='utf-8',newline='').write(t)
sub(f,'if (!kosong) { tunjuk(null); return; }','if (!kosong) { map.removeLayer(PetaKota.dasar(map)); tunjuk(null); return; }')
sub(f,'map.addLayer(PETA.satelit[0]);\n','PetaKota.dasar(map).addTo(map);\n')
t=open(f,encoding='utf-8',newline='').read()
a=t.index('    const dekat = kota.map(k => ({ k, j:map.distance'); b=t.index('  });',a)
t=t[:a]+'    kirim({ tanda:PetaKota.titik(e.latlng, tanda) });\n'+t[b:]
open(f,'w',encoding='utf-8',newline='').write(t)
sub(f,'if (d.tanda) tunjuk(d.tanda);','if (d.tanda) tunjuk(d.tanda);\n    if (d.hapusTanda) tunjuk(null);')
sub(f,'tunjuk(null); ch && ch.postMessage({ hapusTanda:1 }); });','kirim({ hapusTanda:1 }); });')
sub(f,'  function label() {\n','''  if (panel) mini = PetaKota.panel(kotak, () => ({ t:tanda, model }), t => { if (!kosong) tayang({ kosong:true }); kirim({ tanda:t }); });
  function label() {
    if (mini) mini.tampil(golongan === "kota" || golongan === "distrik");
''')
sub(f,'terapkan(); gambarGrup(); label();\n})();','const awalTanda = baca("peta_tanda", null); terapkan(); if (kosong) tunjuk(awalTanda); gambarGrup(); label();\n})();')
sub(f,'peta-bdi.js?v=1','peta-bdi.js?v=2')
g='sppn/peta-bdi.js'
t=open(g,encoding='utf-8').read()
a=t.index('.bdi-p.panah:before{'); b=t.index('@keyframes bdi-turun',a)
svg="%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-10 -10 80 100'%3E%3Cpath d='M19 2H41V40H58L30 76L2 40H19Z' fill='none' stroke='white' stroke-width='17' stroke-linejoin='round'/%3E%3Cpath d='M19 2H41V40H58L30 76L2 40H19Z' fill='%23ff1f12' stroke='%23ffd400' stroke-width='9' stroke-linejoin='round'/%3E%3C/svg%3E"
t=t[:a]+'.bdi-p.panah:before{content:"";position:absolute;left:-60px;top:-140px;width:120px;height:150px;background:url("'+svg+'") center/contain no-repeat;animation:bdi-turun .8s ease-in-out infinite alternate}\n.bdi.kecil .bdi-p.panah{transform:scale(.6)}\n'+t[b:]
open(g,'w',encoding='utf-8').write(t)
sub('index.html','peta-sppn.html?panel&v=31','peta-sppn.html?panel&v=32')
sub('sw.js','"book-vp-shell-v238"','"book-vp-shell-v239"')
