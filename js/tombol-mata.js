// book315 -- tombol mata 👁 di semua kolom password (termasuk yang dibuat belakangan).
(function () {
  function pasang(input) {
    if (input.dataset.mata) return;
    input.dataset.mata = "1";
    const bungkus = document.createElement("span");
    bungkus.style.cssText = "position:relative;display:block;width:100%";
    input.before(bungkus); bungkus.append(input);
    input.style.boxSizing = "border-box"; input.style.width = "100%"; input.style.paddingRight = "48px";
    const b = document.createElement("button");
    b.type = "button"; b.textContent = "👁"; b.setAttribute("aria-label", "Tampilkan password"); b.setAttribute("aria-pressed", "false");
    b.style.cssText = "position:absolute;right:4px;top:0;bottom:0;width:42px;border:0;background:transparent;font-size:20px;cursor:pointer;opacity:.55";
    b.onclick = () => {
      const lihat = input.type === "password";
      input.type = lihat ? "text" : "password";
      input.autocapitalize = "none"; input.spellcheck = false;
      b.style.opacity = lihat ? "1" : ".55"; b.setAttribute("aria-pressed", String(lihat));
      b.setAttribute("aria-label", lihat ? "Sembunyikan password" : "Tampilkan password");
    };
    bungkus.append(b);
  }
  const cari = () => document.querySelectorAll('input[type="password"]').forEach(pasang);
  cari();
  new MutationObserver(cari).observe(document.body, { childList: true, subtree: true });
})();
