// ============================================================
//  🎉 EFEK LAYAR RIA (book184) -- dipakai bersama oleh:
//    • Pustaka Media (index.html)  : tombol 🧸 di pinggir kiri bawah (+ menu ⋯)
//    • Studio Presentasi           : tombol di tab Efek -> dikirim ke Layar 2
//                                    ({type:"funfx"} -> present.html)
//  Efek: 🎉 Pesta dari bawah / dari atas (topi, terompet, konfeti, pita),
//        🏆 Golden Buzzer (emas turun + lagu), 🧸 Boneka bengong/berpikir
//        berjalan, 🤫 Boneka orang tua "Ssst" lalu menunjuk jam.
//  MANDIRI: semua gambar = SVG/emoji, semua suara disintesis (tanpa file).
//  Lagu bisa diganti dengan link MP3 sendiri (setSoundUrl). Modul ini tidak
//  menyentuh Alkitab/Kidung -- hanya menambah satu lapisan sementara di atas
//  layar (pointer-events: none) yang dihapus otomatis setelah selesai.
// ============================================================
const FunFX = (function () {
  "use strict";

  const LIST = [
    { id: "party-bottom", icon: "🎉", label: "Pesta dari bawah", song: "party" },
    { id: "party-top", icon: "🎊", label: "Pesta dari atas", song: "party" },
    { id: "golden", icon: "🏆", label: "Golden Buzzer", song: "golden" },
    { id: "walker", icon: "🧸", label: "Boneka bengong", song: null },
    { id: "shush", icon: "🤫", label: "Boneka orang tua: Ssst!", song: null },
    { id: "icecream", icon: "🍦", label: "Es Krim Tenang (hadiah duduk diam)", song: null },
    { id: "aquarium", icon: "🐠", label: "Akuarium Tenang", song: null },
    { id: "count", icon: "🔢", label: "Hitung Hewan (kuda, gajah, ayam, anak, logo)", song: null },
    { id: "amen-all", icon: "🙏", label: "Amin bersama", song: "amen_all" },
    { id: "amen-male", icon: "👨", label: "Amin pria", song: "amen_male" },
    { id: "amen-female", icon: "👩", label: "Amin wanita", song: "amen_female" },
    { id: "amen-kids", icon: "🧒", label: "Amin anak-anak", song: "amen_kids" },
    { id: "call-lord", icon: "🙌", label: "Seru nama Tuhan", song: "call_lord" },
    { id: "sun", icon: "☀️", label: "Matahari (kilauan, tanpa suara)", song: null },
    { id: "word-amen", icon: "✨", label: "Tulisan AMIN timbul (silau 3D)", song: null },
    { id: "word-haleluya", icon: "✨", label: "Tulisan HALELUYA timbul (silau 3D)", song: null },
    { id: "word-lord", icon: "✨", label: "Tulisan O TUHAN YESUS timbul (silau 3D)", song: null },
    { id: "word-puji", icon: "✨", label: "Tulisan PUJI TUHAN timbul (silau 3D)", song: null },
    { id: "word-custom", icon: "✨", label: "Tulisan CUSTOM timbul (ketik di kolom teks)", song: null },
    { id: "img-bounce", icon: "🖼️", label: "Gambar upload memantul keliling layar", song: null },
    { id: "veh-train", icon: "🚂", label: "Kereta api berasap (Berjalan bersama Yesus)", song: null },
    { id: "veh-carriage", icon: "🐴", label: "Kereta kuda (Berjalan bersama Yesus)", song: null },
    { id: "veh-car", icon: "🚗", label: "Mobil (Berjalan bersama Yesus)", song: null },
    { id: "veh-heli", icon: "🚁", label: "Helikopter (Terbang bersama Tuhan Yesus)", song: null },
    { id: "veh-plane", icon: "✈️", label: "Pesawat terbang (Terbang bersama Tuhan Yesus)", song: null },
    { id: "veh-balloon", icon: "🎈", label: "Balon udara (Terbang bersama Tuhan Yesus)", song: null },
    { id: "veh-minibus", icon: "🚙", label: "Minibus hijau (Berjalan bersama Yesus)", song: null },
    { id: "veh-motor", icon: "🏍️", label: "Sepeda motor (Berjalan bersama Yesus)", song: null },
    { id: "veh-bus", icon: "🚌", label: "Bus biru (Berjalan bersama Yesus)", song: null },
    { id: "veh-ship", icon: "🚢", label: "Kapal laut putih (Berlayar bersama Yesus)", song: null },
    { id: "veh-becak", icon: "🛺", label: "Becak (Berjalan bersama Yesus)", song: null },
    { id: "veh-bike", icon: "🚲", label: "Sepeda (Berjalan bersama Yesus)", song: null },
  ];
  const SONG_LABEL = { party: "Lagu Pesta", golden: "Lagu Golden Buzzer", amen_all: "Suara Amin Bersama", amen_male: "Suara Amin Pria", amen_female: "Suara Amin Wanita", amen_kids: "Suara Amin Anak-anak", call_lord: "Suara Seru Nama Tuhan" };
  const LS_PREFIX = "funfx_song_";

  let cfg = {};
  let ownCtx = null;
  let running = []; // fungsi pembersih efek yang sedang jalan

  // ------------------------------------------------------------
  //  Util
  // ------------------------------------------------------------
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const vw = () => window.innerWidth || document.documentElement.clientWidth || 800;
  const vh = () => window.innerHeight || document.documentElement.clientHeight || 600;
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function animate(el, frames, opts) {
    if (!el || typeof el.animate !== "function") return Promise.resolve();
    try {
      const a = el.animate(frames, opts);
      return a.finished ? a.finished.catch(() => {}) : sleep((opts && opts.duration) || 0);
    } catch (e) { return Promise.resolve(); }
  }

  // ------------------------------------------------------------
  //  Lapisan tampilan (ikut elemen layar-penuh bila sedang layar penuh)
  // ------------------------------------------------------------
  function host() {
    return document.fullscreenElement || document.webkitFullscreenElement || document.body;
  }
  function ensureStyle() {
    if (document.getElementById("funfxStyle")) return;
    const st = document.createElement("style");
    st.id = "funfxStyle";
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  function makeLayer() {
    ensureStyle();
    const l = document.createElement("div");
    l.className = "ff-layer";
    host().appendChild(l);
    return l;
  }
  function register(layer, extraCleanup) {
    const clean = () => {
      try { if (extraCleanup) extraCleanup(); } catch (e) { /* abaikan */ }
      if (layer.parentNode) layer.parentNode.removeChild(layer);
      running = running.filter((f) => f !== clean);
    };
    running.push(clean);
    return clean;
  }
  // book195: ikut menghentikan SEMUA suara berkas yang sedang bunyi (Amin, Seru Nama Tuhan, lagu efek, efek suara) lewat cfg.stopAudio (SoundFX.stopAllPlayback).
  function stopAll() { running.slice().forEach((f) => f()); stopSong(); try { if (cfg.stopAudio) cfg.stopAudio(); } catch (e) { /* abaikan */ } }

  // ------------------------------------------------------------
  //  Audio (disintesis) + lagu kustom
  // ------------------------------------------------------------
  function ctx() {
    if (cfg.getAudioContext) return cfg.getAudioContext();
    if (!ownCtx) ownCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (ownCtx.state === "suspended" && ownCtx.resume) ownCtx.resume();
    return ownCtx;
  }
  function dest() { return cfg.getDestination ? cfg.getDestination() : ctx().destination; }
  function tone(freq, t0, dur, type, vol, glideTo) {
    const c = ctx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, c.currentTime + t0);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, c.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, c.currentTime + t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(g); g.connect(dest());
    o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
  }
  function noise(t0, dur, vol, freq, q, mod) {
    const c = ctx();
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q || 1;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    if (mod) { // tepuk tangan: naik-turun acak
      for (let t = 0; t < dur; t += 0.06) g.gain.linearRampToValueAtTime(vol * rnd(0.2, 1), c.currentTime + t0 + t);
      g.gain.linearRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    } else {
      g.gain.exponentialRampToValueAtTime(vol, c.currentTime + t0 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    }
    src.connect(f); f.connect(g); g.connect(dest());
    src.start(c.currentTime + t0); src.stop(c.currentTime + t0 + dur + 0.05);
  }
  const SOUNDS = {
    // book193: suara bawaan (sintesis) Amin & Seru Nama Tuhan -- dipakai kalau operator belum memasukkan suara sendiri.
    "amen-all"() { [196, 247, 330].forEach((f) => { tone(f, 0, 0.35, "triangle", 0.08); tone(f * 0.99, 0.4, 0.8, "triangle", 0.08); }); },
    "amen-male"() { tone(130, 0, 0.3, "triangle", 0.12); tone(110, 0.38, 0.8, "triangle", 0.12); },
    "amen-female"() { tone(260, 0, 0.3, "triangle", 0.1); tone(220, 0.38, 0.8, "triangle", 0.1); },
    "amen-kids"() { tone(440, 0, 0.25, "sine", 0.1); tone(392, 0.3, 0.6, "sine", 0.1); },
    "call-lord"() { [262, 330, 392, 523].forEach((f, i) => tone(f, i * 0.25, 1.2, "sine", 0.08)); },
    party() {
      noise(0, 0.12, 0.5, 900, 0.7);                 // pop
      noise(0.05, 0.12, 0.4, 2500, 0.7);
      tone(420, 0.1, 0.5, "sawtooth", 0.12, 760);    // terompet
      tone(520, 0.7, 0.5, "sawtooth", 0.12, 900);
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 1.2 + i * 0.13, 0.25, "triangle", 0.14));
      noise(1.2, 2.2, 0.12, 1800, 0.6, true);        // sorak/tepuk
    },
    golden() {
      [392, 523, 659, 784, 1047].forEach((f, i) => { tone(f, i * 0.12, 0.9, "triangle", 0.16); tone(f * 2, i * 0.12, 0.7, "sine", 0.06); });
      [1047, 1319, 1568].forEach((f) => tone(f, 0.7, 2.4, "sine", 0.1));
      for (let i = 0; i < 14; i++) tone(rnd(2200, 4200), 0.8 + i * 0.12, 0.18, "sine", 0.05); // gemerlap
      noise(0.8, 4.2, 0.18, 1800, 0.6, true);        // tepuk tangan meriah
    },
    walker() { // langkah kecil + "hmm?"
      [0, 0.45, 0.9, 1.35].forEach((t) => tone(180, t, 0.08, "sine", 0.18, 120));
      tone(260, 3.4, 0.5, "sine", 0.1, 340);
      tone(300, 4.3, 0.4, "triangle", 0.08, 420);
    },
    shush() { // "ssssst" + tik-tik jam
      noise(0, 0.9, 0.35, 6000, 1.2);
      noise(4.6, 0.7, 0.22, 6000, 1.2);
      [8.2, 8.7, 9.2, 9.7].forEach((t) => tone(1500, t - 3.0, 0.04, "square", 0.05));
    },
  };
  let songEl = null;
  function stopSong() {
    if (songEl) { try { songEl.pause(); } catch (e) { /* abaikan */ } songEl = null; }
  }
  // book195 -- batas durasi putar per suara (detik; 0 = putar penuh). Suara "Amin" bawaan dipotong 8 detik supaya berkas panjang (mis. 3 menit)
  // tidak terus bunyi; bisa diubah di kolom "✂️ potong" tiap baris suara.
  const BUILD = "199"; // dipakai "Cek versi Layar 2" (Studio membandingkan dengan versi yang termuat di Layar 2)
  const MAX_DEFAULT = { amen_all: 8, amen_male: 8, amen_female: 8, amen_kids: 8, call_lord: 12 };
  function getSongMax(song) {
    try { const v = localStorage.getItem(LS_PREFIX + "max_" + song); if (v !== null && v !== "") return Math.max(0, Number(v) || 0); } catch (e) { /* abaikan */ }
    return MAX_DEFAULT[song] || 0;
  }
  // Bisa diisi detik ("90") atau menit:detik ("1:30").
  function parseSecs(v) { v = String(v || "").trim(); const m = /^(\d+):(\d{1,2})$/.exec(v); return m ? Number(m[1]) * 60 + Number(m[2]) : Math.max(0, Number(v.replace(",", ".")) || 0); }
  function setSongMax(song, n) { try { localStorage.setItem(LS_PREFIX + "max_" + song, String(Math.max(0, parseSecs(n)))); } catch (e) { /* abaikan */ } }
  function getSongUrl(song) { try { return localStorage.getItem(LS_PREFIX + song) || ""; } catch (e) { return ""; } }
  function setSongUrl(song, url) {
    try { if (url) localStorage.setItem(LS_PREFIX + song, url); else localStorage.removeItem(LS_PREFIX + song); } catch (e) { /* abaikan */ }
  }
  // Link Google Drive -> link unduh langsung (sama pola dengan efek suara lain di proyek ini)
  function normalizeUrl(u) {
    const m = String(u || "").match(/drive\.google\.com\/file\/d\/([^/]+)/) || String(u || "").match(/drive\.google\.com\/open\?id=([^&]+)/);
    return m ? "https://drive.google.com/uc?export=download&id=" + m[1] : String(u || "");
  }
  function playSound(effect, srcOverride) {
    try {
      const url = srcOverride || (effect.song ? getSongUrl(effect.song) : "");
      if (url) {
        if (effect.id.indexOf("amen") !== 0) stopSong(); // book193: Amin singkat tidak memotong lagu/efek lain yang sedang jalan
        if (cfg.playUrl) { cfg.playUrl(normalizeUrl(url), { maxSec: effect.song ? getSongMax(effect.song) : 0 }); return; }
        songEl = new Audio(normalizeUrl(url));
        songEl.volume = 1;
        const mx = effect.song ? getSongMax(effect.song) : 0;
        if (mx > 0) { const el = songEl; setTimeout(() => { try { el.pause(); } catch (e) { /* abaikan */ } }, mx * 1000); }
        const p = songEl.play();
        if (p && p.catch) p.catch(() => {});
        return;
      }
      const key = effect.id.indexOf("party") === 0 ? "party" : effect.id;
      if (SOUNDS[key]) SOUNDS[key]();
    } catch (e) { /* suara gagal tidak boleh menghentikan tampilan */ }
  }

  // ------------------------------------------------------------
  //  🎉 Pesta: konfeti, topi, terompet, pita dari pojok
  // ------------------------------------------------------------
  const CONFETTI = ["#ff4d6d", "#ffd23f", "#3bceac", "#4ea8de", "#a45cf0", "#ff9f1c", "#ffffff"];
  const EMOJI = ["🎩", "🥳", "🎺", "🎈", "🎉", "🎊", "🪅", "🎁"];
  function parabola(x0, y0, vx, vy, g, T) {
    const frames = [];
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * T;
      frames.push({ x: x0 + vx * t, y: y0 + vy * t + 0.5 * g * t * t });
    }
    return frames;
  }
  async function party(fromTop, text) {
    const layer = makeLayer();
    const clean = register(layer);
    const W = vw(), H = vh();
    const corners = fromTop ? [[0, 0, 1], [W, 0, -1]] : [[0, H, 1], [W, H, -1]];
    const jobs = [];
    corners.forEach(([cx, cy, dir]) => {
      const total = 46;
      for (let i = 0; i < total; i++) {
        const el = document.createElement("div");
        const kind = i < 9 ? "emoji" : i < 15 ? "streamer" : "confetti";
        el.className = "ff-p";
        let size;
        if (kind === "emoji") { el.textContent = pick(EMOJI); size = rnd(30, 52); el.style.fontSize = size + "px"; }
        else if (kind === "streamer") { size = rnd(60, 110); el.style.width = "6px"; el.style.height = size + "px"; el.style.background = pick(CONFETTI); el.style.borderRadius = "3px"; }
        else { size = rnd(8, 14); el.style.width = size + "px"; el.style.height = size * rnd(0.5, 1.2) + "px"; el.style.background = pick(CONFETTI); }
        layer.appendChild(el);
        const spread = rnd(0.25, 1);
        const speed = rnd(0.55, 1.15) * Math.max(W, H) * (fromTop ? 0.55 : 0.95);
        let vx, vy;
        if (fromTop) { const ang = rnd(15, 75) * Math.PI / 180; vx = dir * Math.cos(ang) * speed * spread; vy = Math.sin(ang) * speed * 0.35; }
        else { const ang = rnd(50, 82) * Math.PI / 180; vx = dir * Math.cos(ang) * speed; vy = -Math.sin(ang) * speed; }
        const T = rnd(2.4, 3.8);
        const g = H * (fromTop ? 0.9 : 1.15) / 1.0;
        const f = parabola(cx, cy, vx, vy, g, T).map((p, k, a) => ({
          transform: `translate(${p.x}px, ${p.y}px) rotate(${k * rnd(30, 70) * (dir)}deg)`,
          opacity: k > a.length - 3 ? 0.2 : 1,
        }));
        jobs.push(animate(el, f, { duration: T * 1000, delay: rnd(0, fromTop ? 500 : 250), easing: "linear", fill: "forwards" }));
      }
    });
    if (text) {
      const b = document.createElement("div");
      b.className = "ff-banner";
      b.textContent = text;
      layer.appendChild(b);
      animate(b, [{ opacity: 0, transform: "translate(-50%,-50%) scale(.4)" }, { opacity: 1, transform: "translate(-50%,-50%) scale(1.08)", offset: 0.25 }, { opacity: 1, transform: "translate(-50%,-50%) scale(1)", offset: 0.85 }, { opacity: 0, transform: "translate(-50%,-50%) scale(1)" }], { duration: 4200, fill: "forwards" });
    }
    await Promise.all(jobs);
    clean();
  }

  // ------------------------------------------------------------
  //  🏆 Golden Buzzer
  // ------------------------------------------------------------
  const BUZZER_SVG = `<svg viewBox="0 0 220 200" class="ff-buzzer-svg" aria-hidden="true">
    <defs>
      <radialGradient id="ffGold" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#fff6b0"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#b8860b"/></radialGradient>
      <linearGradient id="ffGoldBase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5c542"/><stop offset="1" stop-color="#8a6508"/></linearGradient>
    </defs>
    <ellipse cx="110" cy="178" rx="92" ry="16" fill="#00000055"/>
    <path d="M24 150 Q24 176 110 176 Q196 176 196 150 L196 126 L24 126Z" fill="url(#ffGoldBase)" stroke="#6b4c06" stroke-width="3"/>
    <ellipse cx="110" cy="126" rx="86" ry="22" fill="#e0a916" stroke="#6b4c06" stroke-width="3"/>
    <path d="M44 124 Q44 40 110 40 Q176 40 176 124 Q110 146 44 124Z" fill="url(#ffGold)" stroke="#6b4c06" stroke-width="3"/>
    <ellipse cx="86" cy="76" rx="22" ry="12" fill="#ffffffaa" transform="rotate(-25 86 76)"/>
  </svg>`;
  async function golden(text) {
    const layer = makeLayer();
    const clean = register(layer);
    const W = vw(), H = vh();
    const glow = document.createElement("div");
    glow.className = "ff-gold-glow";
    layer.appendChild(glow);
    const rays = document.createElement("div");
    rays.className = "ff-gold-rays";
    layer.appendChild(rays);
    const stage = document.createElement("div");
    stage.className = "ff-gold-stage";
    stage.innerHTML = BUZZER_SVG + `<div class="ff-gold-text"><span>${esc(text || "GOLDEN BUZZER!")}</span></div>`;
    layer.appendChild(stage);
    // book191 -- teks panjang (mis. "Selamat Ulang Tahun ...") dikecilkan otomatis sampai seluruh piala + teks muat di layar.
    try {
      const gt = stage.querySelector(".ff-gold-text");
      let fs = Math.min(72, W * 0.065);
      gt.style.fontSize = fs + "px";
      const bottomOf = () => H * 0.45 - 0.26 * Math.min(W, H) + stage.offsetHeight;
      while (bottomOf() > H * 0.96 && fs > 20) { fs -= 2; gt.style.fontSize = fs + "px"; }
    } catch (e) { /* ukuran bawaan CSS tetap dipakai */ }
    const jobs = [];
    jobs.push(animate(glow, [{ opacity: 0 }, { opacity: 0.95, offset: 0.08 }, { opacity: 0.45, offset: 0.4 }, { opacity: 0 }], { duration: 7500, fill: "forwards" }));
    jobs.push(animate(rays, [{ opacity: 0, transform: "translate(-50%,-50%) rotate(0deg)" }, { opacity: 0.8, offset: 0.12 }, { opacity: 0.6, offset: 0.8 }, { opacity: 0, transform: "translate(-50%,-50%) rotate(120deg)" }], { duration: 7500, fill: "forwards", easing: "linear" }));
    jobs.push(animate(stage, [
      { opacity: 0, transform: `translate(-50%, ${-H}px) scale(.6)` },
      { opacity: 1, transform: "translate(-50%, 20px) scale(1.05)", offset: 0.14 },
      { transform: "translate(-50%, -6px) scale(.98)", offset: 0.2 },
      { transform: "translate(-50%, 0) scale(1)", offset: 0.26 },
      { opacity: 1, transform: "translate(-50%, 0) scale(1.06)", offset: 0.5 },
      { opacity: 1, transform: "translate(-50%, 0) scale(1)", offset: 0.85 },
      { opacity: 0, transform: "translate(-50%, 0) scale(1.1)" },
    ], { duration: 7500, fill: "forwards" }));
    // hujan emas
    const golds = ["#ffd23f", "#f5b800", "#ffe680", "#d4a017", "#fff1a8"];
    for (let i = 0; i < 130; i++) {
      const el = document.createElement("div");
      el.className = "ff-p";
      const s = rnd(7, 16);
      if (Math.random() < 0.25) { el.textContent = pick(["✦", "★", "✨"]); el.style.color = pick(golds); el.style.fontSize = s * 1.8 + "px"; }
      else { el.style.width = s + "px"; el.style.height = s * rnd(0.5, 1.4) + "px"; el.style.background = `linear-gradient(135deg, ${pick(golds)}, #b8860b)`; }
      layer.appendChild(el);
      const x0 = rnd(0, W), sway = rnd(-90, 90), T = rnd(3.2, 5.8);
      const fr = [];
      for (let k = 0; k <= 12; k++) {
        const p = k / 12;
        fr.push({ transform: `translate(${x0 + Math.sin(p * 6 + i) * sway}px, ${-40 + p * (H + 90)}px) rotate(${p * rnd(360, 900)}deg)`, opacity: p > 0.92 ? 0.1 : 1 });
      }
      jobs.push(animate(el, fr, { duration: T * 1000, delay: rnd(300, 3200), easing: "linear", fill: "forwards" }));
    }
    await Promise.all(jobs);
    clean();
  }

  // ------------------------------------------------------------
  //  🧸 Boneka bengong / berpikir berjalan
  // ------------------------------------------------------------
  const WALKER_SVG = `<svg viewBox="0 0 140 190" class="ff-doll-svg" aria-hidden="true">
    <g class="ff-w-all">
      <g class="ff-leg ff-leg-l" style="transform-origin:58px 130px"><rect x="51" y="128" width="14" height="40" rx="7" fill="#3b4a8c"/><ellipse cx="55" cy="172" rx="13" ry="6.5" fill="#e04e4e"/></g>
      <g class="ff-leg ff-leg-r" style="transform-origin:82px 130px"><rect x="75" y="128" width="14" height="40" rx="7" fill="#3b4a8c"/><ellipse cx="85" cy="172" rx="13" ry="6.5" fill="#e04e4e"/></g>
      <g class="ff-arm ff-arm-l" style="transform-origin:46px 94px"><rect x="38" y="90" width="12" height="38" rx="6" fill="#4aa3df"/><circle cx="44" cy="130" r="7" fill="#ffd9b3"/></g>
      <rect x="44" y="84" width="52" height="52" rx="18" fill="#4aa3df"/>
      <rect x="44" y="116" width="52" height="8" fill="#2f86bd"/>
      <g class="ff-arm ff-arm-r" style="transform-origin:94px 94px"><rect x="90" y="90" width="12" height="38" rx="6" fill="#4aa3df"/><circle cx="96" cy="130" r="7" fill="#ffd9b3"/></g>
      <g class="ff-w-head" style="transform-origin:70px 80px">
        <circle cx="70" cy="50" r="36" fill="#ffd9b3"/>
        <path d="M33 48 Q34 11 70 11 Q106 11 107 48 Q92 30 70 33 Q48 30 33 48Z" fill="#6b3f1d"/>
        <circle cx="48" cy="62" r="6" fill="#ff9aa2" opacity=".6"/><circle cx="92" cy="62" r="6" fill="#ff9aa2" opacity=".6"/>
        <circle cx="56" cy="52" r="8" fill="#fff"/><circle cx="84" cy="52" r="8" fill="#fff"/>
        <circle class="ff-pupil" cx="56" cy="53" r="4" fill="#2b2118"/><circle class="ff-pupil" cx="84" cy="53" r="4" fill="#2b2118"/>
        <ellipse class="ff-mouth" cx="70" cy="72" rx="4.5" ry="3.5" fill="#c0504d"/>
      </g>
    </g>
  </svg>`;
  async function walker() {
    const layer = makeLayer();
    const doll = document.createElement("div");
    doll.className = "ff-walker ff-walking";
    doll.innerHTML = `<div class="ff-bubble" hidden></div>${WALKER_SVG}`;
    layer.appendChild(doll);
    doll.style.pointerEvents = "auto";
    let dead = false;
    const clean = register(layer, () => { dead = true; });
    doll.addEventListener("click", () => clean()); // ketuk bonekanya = pergi
    const bubble = doll.querySelector(".ff-bubble");
    const say = (t) => { if (t) { bubble.hidden = false; bubble.textContent = t; } else bubble.hidden = true; };
    const W = vw();
    const dw = doll.offsetWidth || 120;
    const move = async (x1, ms, flip) => {
      if (dead) return;
      doll.classList.add("ff-walking"); doll.classList.remove("ff-bengong", "ff-think");
      say("");
      const x0 = parseFloat(doll.dataset.x || String(-dw - 20));
      const svg = doll.querySelector(".ff-doll-svg");
      if (svg) svg.style.transform = `scaleX(${flip})`;
      await animate(doll, [{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], { duration: ms, easing: "linear", fill: "forwards" });
      doll.dataset.x = String(x1);
    };
    const stand = async (mode, texts, ms) => {
      if (dead) return;
      doll.classList.remove("ff-walking"); doll.classList.add(mode);
      for (let i = 0; i < texts.length; i++) { if (dead) return; say(texts[i]); await sleep(ms / texts.length); }
    };
    await move(W * 0.22, 3200, 1);
    await stand("ff-bengong", ["…", "💭", "..."], 2700);
    await move(W * 0.5, 3000, 1);
    await stand("ff-think", ["🤔", "hmm…?", "💡"], 3000);
    await move(W * 0.2, 3600, -1);        // balik arah sebentar, seperti bingung
    await stand("ff-bengong", ["💭", "…"], 2000);
    await move(W + dw + 40, 5200, 1);
    clean();
  }

  // ------------------------------------------------------------
  //  🤫 Boneka orang tua: "Ssst" -> menoleh -> menunjuk jam
  // ------------------------------------------------------------
  const ELDER_SVG = `<svg viewBox="0 0 260 300" class="ff-elder-svg" aria-hidden="true">
    <path d="M18 300 Q20 214 130 204 Q240 214 242 300Z" fill="#2f7f7a"/>
    <path d="M104 206 L130 246 L156 206 Q130 196 104 206Z" fill="#fff"/>
    <rect x="112" y="170" width="36" height="44" rx="14" fill="#e8b88a"/>
    <g class="ff-e-larm">
      <path d="M214 300 L204 206" stroke="#2f7f7a" stroke-width="40" stroke-linecap="round" fill="none"/>
      <rect x="190" y="176" width="30" height="34" rx="9" fill="#2f7f7a"/>
      <g class="ff-e-watch" transform="translate(205 168)">
        <rect x="-8" y="2" width="16" height="26" rx="4" fill="#5a3a22"/>
        <circle r="24" fill="#d4af37" stroke="#8a6508" stroke-width="3"/>
        <circle r="19" fill="#fffdf2"/>
        <g stroke="#444" stroke-width="2" stroke-linecap="round"><path d="M0 -17 V-13"/><path d="M0 17 V13"/><path d="M-17 0 H-13"/><path d="M17 0 H13"/></g>
        <path class="ff-e-hand-h" d="M0 0 V-9" stroke="#222" stroke-width="3" stroke-linecap="round"/>
        <path class="ff-e-hand-m" d="M0 0 V-14" stroke="#c0392b" stroke-width="2" stroke-linecap="round"/>
      </g>
    </g>
    <g class="ff-e-head" style="transform-origin:130px 170px">
      <path d="M50 118 Q40 80 70 62 Q76 100 70 140Z" fill="#f2f2f2"/>
      <path d="M210 118 Q220 80 190 62 Q184 100 190 140Z" fill="#f2f2f2"/>
      <ellipse cx="62" cy="122" rx="11" ry="17" fill="#e8b88a"/><ellipse cx="198" cy="122" rx="11" ry="17" fill="#e8b88a"/>
      <ellipse cx="130" cy="116" rx="70" ry="84" fill="#f3c9a0"/>
      <path d="M62 78 Q130 26 198 78 Q170 56 130 58 Q92 56 62 78Z" fill="#f2f2f2"/>
      <g class="ff-e-feat">
        <g stroke="#d9a679" stroke-width="2.5" fill="none" stroke-linecap="round"><path d="M92 80 Q130 70 168 80"/><path d="M96 90 Q130 82 164 90"/><path d="M74 118 l-9 3"/><path d="M186 118 l9 3"/></g>
        <path d="M82 98 Q100 86 118 98 Q100 94 82 98Z" fill="#e6e6e6" stroke="#bdbdbd" stroke-width="2"/>
        <path d="M142 98 Q160 86 178 98 Q160 94 142 98Z" fill="#e6e6e6" stroke="#bdbdbd" stroke-width="2"/>
        <ellipse cx="100" cy="114" rx="11" ry="8" fill="#fff"/><ellipse cx="160" cy="114" rx="11" ry="8" fill="#fff"/>
        <circle class="ff-e-pupil" cx="100" cy="114" r="4.5" fill="#3a2a1c"/><circle class="ff-e-pupil" cx="160" cy="114" r="4.5" fill="#3a2a1c"/>
        <g stroke="#444" stroke-width="3" fill="none"><circle cx="100" cy="114" r="20"/><circle cx="160" cy="114" r="20"/><path d="M120 112 Q130 106 140 112"/><path d="M80 112 L66 108"/><path d="M180 112 L194 108"/></g>
        <path d="M130 120 Q122 142 130 146 Q140 146 138 140" stroke="#d09a6c" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="86" cy="144" r="9" fill="#f29c9c" opacity=".5"/><circle cx="174" cy="144" r="9" fill="#f29c9c" opacity=".5"/>
        <path d="M100 156 Q116 146 130 154 Q144 146 160 156 Q146 166 130 160 Q114 166 100 156Z" fill="#f4f4f4" stroke="#cfcfcf" stroke-width="2"/>
        <path class="ff-e-mouth" d="M114 172 Q130 180 146 172" stroke="#b5555a" stroke-width="4" fill="none" stroke-linecap="round" opacity="0"/>
      </g>
    </g>
    <path d="M52 300 L104 222" stroke="#2f7f7a" stroke-width="40" stroke-linecap="round" fill="none"/>
    <g class="ff-e-rhand" style="transform-origin:112px 214px">
      <ellipse cx="116" cy="204" rx="25" ry="21" fill="#f3c9a0" stroke="#d9a679" stroke-width="2"/>
      <rect class="ff-e-finger" x="122" y="132" width="18" height="76" rx="9" fill="#f3c9a0" stroke="#d9a679" stroke-width="2"/>
      <ellipse cx="131" cy="140" rx="6" ry="8" fill="#f9dcc0"/>
      <ellipse cx="98" cy="200" rx="9" ry="14" fill="#f3c9a0" stroke="#d9a679" stroke-width="2" transform="rotate(-30 98 200)"/>
    </g>
  </svg>`;
  async function shush() {
    const layer = makeLayer();
    const wrap = document.createElement("div");
    wrap.className = "ff-elder";
    wrap.innerHTML = ELDER_SVG + `<div class="ff-bubble ff-bubble-elder" hidden></div>`;
    layer.appendChild(wrap);
    wrap.style.pointerEvents = "auto";
    let dead = false;
    const clean = register(layer, () => { dead = true; });
    wrap.addEventListener("click", () => clean());
    const bubble = wrap.querySelector(".ff-bubble");
    const say = (t) => { bubble.hidden = !t; bubble.textContent = t || ""; };
    const set = (cls) => { wrap.classList.remove("ff-e-s0", "ff-e-s1", "ff-e-s2", "ff-e-s3"); wrap.classList.add(cls); };
    await animate(wrap, [{ transform: "translate(-50%, 105%)" }, { transform: "translate(-50%, 0)" }], { duration: 650, easing: "cubic-bezier(.2,1.2,.4,1)", fill: "forwards" });
    if (dead) return;
    set("ff-e-s0"); say("Ssssst…! 🤫");           // jari di bibir
    await sleep(3000); if (dead) return;
    set("ff-e-s1"); say("Mohon tenang ya… 🤫");   // menoleh ke kanannya
    await sleep(1900); if (dead) return;
    set("ff-e-s2"); say("");                       // menoleh ke kiri, tangan kiri naik
    await sleep(900); if (dead) return;
    set("ff-e-s3"); say("Sedang jam ibadah 🙏");  // jari kanan menunjuk jam di tangan kiri
    await sleep(4200); if (dead) return;
    await animate(wrap, [{ transform: "translate(-50%, 0)" }, { transform: "translate(-50%, 105%)" }], { duration: 550, easing: "ease-in", fill: "forwards" });
    clean();
  }

  // ------------------------------------------------------------
  //  BARU (book191, permintaan operator "anak kecil yang suka jalan-jalan bisa diam duduk tenang")
  //  🍦 Es Krim Tenang: tantangan duduk diam bersama -- tiap N detik (bawaan 12) SATU scoop es krim jatuh pelan ke cone;
  //     sesudah 6 scoop tampil "Hebat! ... ambil hadiahmu" (bagikan stiker/permen sesudahnya). Operator bisa menekan ⏹ kapan saja
  //     (mis. kalau ribut lagi: tayangkan ulang supaya mulai dari nol).
  //  🐠 Akuarium Tenang: ikan-ikan berenang pelan + gelembung naik, terus tampil sampai ⏹ Hentikan -- pemandangan yang
  //     menenangkan untuk ditonton (tidak ada suara/kilat).
  // ------------------------------------------------------------
  const IC_FLAVORS = ["#ff9ec4", "#fff1d6", "#9be8c8", "#a9724f", "#ff6b81", "#9ec5ff", "#ffb35c", "#b9e27a", "#c9a0f0", "#fff08a"];
  let icUid = 0;
  const ri = (a, b) => Math.floor(rnd(a, b + 1)); // bilangan bulat acak a..b
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // 1 scoop berbentuk "lumer": kubah + rok bergelombang + tetesan acak; bisa 2 warna (kiri-kanan / atas-bawah); topping meses opsional.
  function icScoopSvg(c1, c2, mode, sprinkles) {
    const id = "icg" + (++icUid);
    const grad = c2 ? `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${mode === "v" ? 'x1="0" y1="0" x2="0" y2="92" ' : 'x1="0" y1="0" x2="100" y2="0" '}><stop offset="${mode === "v" ? ".38" : ".5"}" stop-color="${c1}"/><stop offset="${mode === "v" ? ".38" : ".5"}" stop-color="${c2}"/></linearGradient>` : "";
    const f = c2 ? `url(#${id})` : c1;
    let drips = "";
    const n = ri(2, 3);
    for (let k = 0; k < n; k++) { const x = 14 + k * 28 + ri(0, 10), len = ri(16, 30); drips += `<rect x="${x}" y="58" width="9" height="${len}" rx="4.5" fill="${f}"/>`; }
    let spr = "";
    if (sprinkles) { const cols = ["#ff4d6d", "#4dabf7", "#ffd43b", "#51cf66", "#fff"]; for (let k = 0; k < 11; k++) { const x = ri(22, 76), y = ri(12, 44), r = ri(0, 160); spr += `<rect x="${x}" y="${y}" width="9" height="3" rx="1.5" fill="${pick(cols)}" transform="rotate(${r} ${x} ${y})"/>`; } }
    return `<svg viewBox="0 0 100 92" aria-hidden="true"><defs>${grad}</defs>
      <path d="M4 56 C4 22 24 4 50 4 C76 4 96 22 96 56Z" fill="${f}"/>
      <path d="M2 54 Q2 68 14 66 Q26 66 28 57 Q36 72 48 66 Q58 63 60 57 Q70 72 82 66 Q98 64 98 54Z" fill="${f}"/>
      ${drips}<ellipse cx="33" cy="22" rx="12" ry="6.5" fill="#fff" opacity=".38" transform="rotate(-25 33 22)"/>${spr}</svg>`;
  }
  function icVesselSvg(kind) {
    if (kind === "cup") return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M6 0 H94 L82 86 Q50 100 18 86Z" fill="#fdf6ec" stroke="#d9c7ad" stroke-width="3"/><path d="M26 0 L30 90 M50 0 V96 M74 0 L70 90" stroke="#f08ca8" stroke-width="5" fill="none"/></svg>`;
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M6 0 H94 L50 100Z" fill="#e8b36a" stroke="#b9823d" stroke-width="3"/><path d="M22 0 L50 62 M50 0 V100 M78 0 L50 62 M14 30 H86 M30 62 H70" stroke="#c98f45" stroke-width="2" fill="none"/></svg>`;
  }
  const CHERRY_SVG = `<svg viewBox="0 0 40 52" aria-hidden="true"><path d="M20 30 C20 14 28 6 36 4" stroke="#3f7d2c" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="20" cy="36" r="14" fill="#d62839"/><ellipse cx="15" cy="31" rx="4" ry="3" fill="#fff" opacity=".55"/></svg>`;
  const WAFER_SVG = `<svg viewBox="0 0 30 90" aria-hidden="true"><rect x="3" y="2" width="24" height="86" rx="3" fill="#efcf8e" stroke="#b98b45" stroke-width="2"/><path d="M3 24 H27 M3 46 H27 M3 68 H27 M15 2 V88" stroke="#c99a52" stroke-width="2"/></svg>`;

  // ------------------------------------------------------------
  //  🍦 Es Krim Tenang (book192): KECIL di pojok kanan bawah (setinggi boneka bengong), latar TRANSPARAN supaya tulisan di belakang tetap
  //  terbaca. BERULANG sampai ⏹ Hentikan: tiap putaran jumlah scoop ACAK (2-7), model ACAK (cone wafel / cup bergaris; scoop lumer
  //  1 warna atau 2 warna kiri-kanan/atas-bawah; meses; ceri; biskuit wafer kotak). Selesai 1 putaran -> "Hebat! ambil hadiahmu", lalu putaran baru.
  // ------------------------------------------------------------
  async function iceCream(text, seconds) {
    const layer = makeLayer();
    let dead = false;
    const clean = register(layer, () => { dead = true; });
    const W = vw(), H = vh(), vm = Math.min(W, H);
    const gap = Math.max(3, Math.min(120, Number(seconds) || 12)) * 1000;
    const pill = document.createElement("div"); pill.className = "ff-pill"; pill.style.bottom = "3vh"; pill.style.opacity = "0"; layer.appendChild(pill);
    const setPill = (t, right) => { pill.textContent = t; pill.style.right = right + "px"; animate(pill, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: "forwards" }); };
    while (!dead) {
      const n = ri(2, 6);
      const units = 1.3 + 1 + 0.46 * (n - 1) + 0.5;             // tinggi total dalam satuan lebar scoop (cone + scoop + ceri)
      const w = Math.min(vm * 0.17, (vm * 0.40) / units);       // tinggi total <= ~40% sisi layar (kecil, kira-kira 2x tinggi boneka bengong untuk 6 scoop)
      const coneH = w * 1.3, step = w * 0.46, scoopH = w * 0.92;
      const box = document.createElement("div"); box.className = "ff-ic2";
      box.style.width = w + "px"; box.style.height = (coneH + step * (n - 1) + scoopH + w * 0.6) + "px";
      layer.appendChild(box);
      const vessel = document.createElement("div");
      vessel.innerHTML = icVesselSvg(Math.random() < 0.7 ? "cone" : "cup");
      const vs = vessel.firstChild; vs.style.cssText = `left:${w * 0.04}px;bottom:0;width:${w * 0.92}px;height:${coneH}px`; box.appendChild(vs);
      const rightPx = W * 0.03 + w + 14;
      const flavors = shuffle(IC_FLAVORS.slice());
      for (let i = 0; i < n; i++) {
        setPill(i === 0 ? (text || "Duduk tenang yuk… 🍦") : `${i} dari ${n} es krim — hebat, terus duduk tenang!`, rightPx);
        await sleep(i === 0 ? Math.min(gap, 3000) : gap); if (dead) return;
        const two = Math.random() < 0.4;
        const holder = document.createElement("div");
        holder.innerHTML = icScoopSvg(flavors[i], two ? flavors[(i + 5) % flavors.length] : null, Math.random() < 0.5 ? "h" : "v", i === n - 1 && Math.random() < 0.5);
        const sv = holder.firstChild;
        sv.style.cssText = `left:0;bottom:${coneH - w * 0.2 + i * step}px;width:${w}px;height:${scoopH}px;z-index:${i + 1}`;
        box.appendChild(sv);
        try { tone(523 + i * 66, 0, 0.5, "sine", 0.06); } catch (e) { /* suara opsional */ }
        await animate(sv, [{ transform: `translateY(${-H * 0.5}px)`, opacity: 0 }, { transform: "translateY(0)", opacity: 1, offset: 0.7 }, { transform: "translateY(-3%)", offset: 0.85 }, { transform: "translateY(0)" }], { duration: 1300, easing: "cubic-bezier(.3,.7,.4,1)", fill: "forwards" });
        if (dead) return;
      }
      const topBottom = coneH - w * 0.2 + (n - 1) * step;
      if (Math.random() < 0.6) { const c = document.createElement("div"); c.innerHTML = CHERRY_SVG; const cs = c.firstChild; cs.style.cssText = `left:${w * 0.34}px;bottom:${topBottom + scoopH * 0.74}px;width:${w * 0.32}px;height:${w * 0.42}px;z-index:99`; box.appendChild(cs); animate(cs, [{ transform: "scale(0)" }, { transform: "scale(1.2)" }, { transform: "scale(1)" }], { duration: 500 }); }
      if (Math.random() < 0.5) { const c = document.createElement("div"); c.innerHTML = WAFER_SVG; const ws = c.firstChild; ws.style.cssText = `left:${w * 0.58}px;bottom:${topBottom + scoopH * 0.45}px;width:${w * 0.26}px;height:${w * 0.78}px;z-index:98;transform:rotate(22deg);transform-origin:50% 90%`; box.appendChild(ws); }
      setPill("🎉 Hebat! Semua duduk tenang — ambil hadiahmu ya! 🎁", rightPx);
      const sp = ["✨", "⭐", "💖"];
      for (let i = 0; i < 10; i++) {
        const e = document.createElement("div"); e.className = "ff-p"; e.textContent = pick(sp); e.style.fontSize = ri(16, 28) + "px"; layer.appendChild(e);
        const x0 = W - w * 1.5 - rnd(0, W * 0.2);
        animate(e, [{ transform: `translate(${x0}px,${H * 0.45}px)`, opacity: 1 }, { transform: `translate(${x0 + rnd(-40, 40)}px,${H}px)`, opacity: 0 }], { duration: rnd(3500, 6000), delay: rnd(0, 1500), easing: "ease-in", fill: "forwards" });
      }
      await sleep(7000); if (dead) return;
      await animate(box, [{ opacity: 1 }, { opacity: 0 }], { duration: 900, fill: "forwards" });
      box.remove(); pill.style.opacity = "0";
      await sleep(1500);
    }
    clean();
  }

  // ------------------------------------------------------------
  //  🐠 Akuarium Tenang (book192): latar TRANSPARAN, ikan kecil + gelembung kecil berenang terus (berulang sampai ⏹).
  // ------------------------------------------------------------
  function aquarium(text) {
    const layer = makeLayer();
    register(layer);
    const W = vw(), H = vh();
    const pill = document.createElement("div"); pill.className = "ff-pill"; pill.style.left = "3vw"; pill.style.bottom = "3vh";
    pill.textContent = text || "Ssst… lihat ikan-ikan berenang 🐠"; layer.appendChild(pill);
    animate(pill, [{ opacity: 0 }, { opacity: 1 }], { duration: 800, fill: "forwards" });
    const fishes = shuffle(["🐠", "🐟", "🐡", "🐠", "🐙", "🐢", "🐟", "🐬", "🦀", "🐳"]).slice(0, 7);
    fishes.forEach((f, i) => {
      const el = document.createElement("div"); el.className = "ff-aq-fish"; el.textContent = f; layer.appendChild(el);
      const y = H * (0.12 + 0.76 * (i / fishes.length)) + rnd(-15, 15), dur = rnd(22000, 38000), ltr = Math.random() < 0.5;
      const x0 = ltr ? -120 : W + 40, x1 = ltr ? W + 40 : -120, flip = ltr ? " scaleX(-1)" : "";
      const fr = [];
      for (let k = 0; k <= 10; k++) { const q = k / 10; fr.push({ transform: `translate(${x0 + (x1 - x0) * q}px, ${y + Math.sin(q * 9 + i) * 18}px)${flip}` }); }
      try { el.animate(fr, { duration: dur, iterations: Infinity, delay: -rnd(0, dur), easing: "linear" }); } catch (e) { /* abaikan */ }
    });
    for (let i = 0; i < 12; i++) {
      const b = document.createElement("div"); b.className = "ff-aq-bub"; const sz = rnd(6, 16); b.style.width = b.style.height = sz + "px"; layer.appendChild(b);
      const x = rnd(0, W), dur = rnd(8000, 15000);
      try { b.animate([{ transform: `translate(${x}px,${H + 20}px)`, opacity: 0.9 }, { transform: `translate(${x + rnd(-30, 30)}px,-30px)`, opacity: 0 }], { duration: dur, iterations: Infinity, delay: -rnd(0, dur), easing: "ease-in" }); } catch (e) { /* abaikan */ }
    }
    return Promise.resolve();
  }

  // ------------------------------------------------------------
  //  🔢 Hitung Hewan (book192): "Coba hitung jumlahnya ya!" -> kuda, gajah, ayam, anak (cowok/cewek ACAK) dan logo pojok kiri atas
  //  muncul satu-satu di tempat ACAK (kecil, tulisan di belakang tetap terbaca). Jumlah tiap jenis ACAK 1-8 (beda tiap kali).
  //  Di akhir: "Sudah tahu jumlahnya?" -> tiap jenis + jumlahnya diumumkan satu per satu di bawah.
  // ------------------------------------------------------------
  async function countGame(text) {
    const layer = makeLayer();
    let dead = false;
    const clean = register(layer, () => { dead = true; });
    const W = vw(), H = vh(), vm = Math.min(W, H);
    const size = Math.max(40, Math.min(84, vm * 0.085));
    const logoEl = document.getElementById("cornerLogo");
    const logoSrc = logoEl && logoEl.getAttribute("src") ? logoEl.src : "";
    const boy = Math.random() < 0.5;
    const cats = [
      { html: "🐴", name: "kuda" }, { html: "🐘", name: "gajah" }, { html: "🐔", name: "ayam" },
      { html: boy ? "👦" : "👧", name: boy ? "anak laki-laki" : "anak perempuan" },
    ];
    if (logoSrc.length > 30) cats.push({ img: logoSrc, name: "logo" });
    let counts; do { counts = cats.map(() => ri(1, 8)); } while (new Set(counts).size < 2);
    const mk = (c, px) => { const d = document.createElement("div"); d.className = "ff-cnt-item"; if (c.img) { const im = document.createElement("img"); im.src = c.img; im.style.width = px * 2 + "px"; im.style.height = "auto"; im.style.maxHeight = px * 1.2 + "px"; d.appendChild(im); } else { d.textContent = c.html; d.style.fontSize = px + "px"; } return d; };
    const pill = document.createElement("div"); pill.className = "ff-pill"; pill.style.left = "50%"; pill.style.top = "3vh"; pill.style.transform = "translateX(-50%)"; layer.appendChild(pill);
    const say = (t) => { pill.textContent = t; animate(pill, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: "forwards" }); };
    say(text || "🔎 Coba hitung jumlahnya ya!");
    await sleep(3500); if (dead) return;
    say("👀 Hitung dalam hati… jangan bilang dulu ya!");
    const order = [];
    cats.forEach((c, ci) => { for (let k = 0; k < counts[ci]; k++) order.push(c); });
    shuffle(order);
    const placed = [];
    for (const c of order) {
      let x = 0, y = 0;
      for (let t = 0; t < 60; t++) {
        x = rnd(W * 0.03, W * 0.97 - size * 2); y = rnd(H * 0.14, H * 0.76 - size); // sisakan pita bawah untuk jawaban
        const inText = y + size > H * 0.34 && y < H * 0.68; // pita tengah = tempat tulisan -- dihindari dulu (40 percobaan pertama), baru boleh bila penuh
        if (inText && t < 30) continue;
        if (placed.every((q) => Math.hypot(q.x - x, q.y - y) > size * 0.95)) break;
      }
      placed.push({ x, y });
      const it = mk(c, size); it.style.left = x + "px"; it.style.top = y + "px"; layer.appendChild(it);
      try { tone(380 + rnd(0, 320), 0, 0.15, "sine", 0.05); } catch (e) { /* suara opsional */ }
      await animate(it, [{ transform: "scale(0) rotate(-20deg)", opacity: 0 }, { transform: "scale(1.2) rotate(6deg)", opacity: 1, offset: 0.7 }, { transform: "scale(1) rotate(0)", opacity: 1 }], { duration: 450, easing: "ease-out", fill: "forwards" });
      if (dead) return;
      try { it.animate([{ translate: "0 0" }, { translate: `0 ${rnd(-6, 6)}px` }, { translate: "0 0" }], { duration: rnd(2500, 4000), iterations: Infinity }); } catch (e) { /* abaikan */ }
      await sleep(550); if (dead) return;
    }
    await sleep(2500); if (dead) return;
    say("🤔 Sudah tahu jumlahnya? Ini jawabannya!");
    await sleep(2500); if (dead) return;
    const res = document.createElement("div"); res.className = "ff-cnt-res"; layer.appendChild(res);
    for (let ci = 0; ci < cats.length; ci++) {
      const chip = document.createElement("div"); chip.className = "ff-cnt-chip";
      const ic = mk(cats[ci], 40); ic.style.position = "static"; ic.style.filter = "none"; ic.style.fontSize = "1em"; if (cats[ci].img) { ic.firstChild.style.width = "2.4em"; ic.firstChild.style.height = "auto"; ic.firstChild.style.maxHeight = "1.2em"; }
      chip.appendChild(ic); chip.appendChild(document.createTextNode(" × " + counts[ci])); res.appendChild(chip);
      try { tone(587 + ci * 70, 0, 0.3, "triangle", 0.07); } catch (e) { /* suara opsional */ }
      await animate(chip, [{ transform: "scale(0)", opacity: 0 }, { transform: "scale(1.15)", opacity: 1, offset: 0.7 }, { transform: "scale(1)", opacity: 1 }], { duration: 500, fill: "forwards" });
      await sleep(2200); if (dead) return;
    }
    say("🎉 Hebat! Cocok dengan hitunganmu?");
    await sleep(15000); if (dead) return;
    await animate(layer, [{ opacity: 1 }, { opacity: 0 }], { duration: 1000, fill: "forwards" });
    clean();
  }

  // ------------------------------------------------------------
  //  🙏 Amin (book193): 4 varian singkat -- bersama (3 orang), pria, wanita, anak-anak. Gambar kecil (sebesar boneka bengong) muncul di bawah,
  //  mengangguk sambil berdoa + gelembung "Amin!", ~2,5 detik lalu hilang. TIDAK menghentikan efek/lagu lain; menekan lagi mengganti Amin sebelumnya.
  //  Suara: link/berkas milik operator (Panel Efek > bagian "Suara", kunci amen_all/male/female/kids); kosong = suara sintesis bawaan.
  // ------------------------------------------------------------
  let amenClean = null;
  // book196 -- posisi gambar Amin: acak tiap kali (bawaan) / TERKUNCI (acak sekali lalu tetap di situ) / kiri / tengah / kanan.
  function getAmenPos() { try { const o = JSON.parse(localStorage.getItem(LS_PREFIX + "amenpos") || "{}") || {}; return { mode: o.mode || "random", x: typeof o.x === "number" ? o.x : null }; } catch (e) { return { mode: "random", x: null }; } }
  function setAmenPos(o) { try { localStorage.setItem(LS_PREFIX + "amenpos", JSON.stringify(o)); } catch (e) { /* abaikan */ } }
  function amenX(optMode) {
    const cur = getAmenPos(), mode = (optMode && optMode.mode) || cur.mode;
    const FIX = { left: 0.12, center: 0.42, right: 0.7 };
    if (FIX[mode] !== undefined) return FIX[mode];
    if (mode === "locked") { if (cur.x === null) { cur.x = rnd(0.12, 0.7); cur.mode = "locked"; setAmenPos(cur); } return cur.x; }
    return rnd(0.12, 0.7);
  }
  async function amen(id, apos) {
    if (amenClean) amenClean();
    const layer = makeLayer();
    let dead = false;
    const clean = register(layer, () => { dead = true; });
    amenClean = clean;
    const kids = ["👦", "👧", "🧒"];
    const people = id === "amen-male" ? ["👨"] : id === "amen-female" ? ["👩"] : id === "amen-kids" ? [pick(kids), pick(kids)] : ["👨", "👩", pick(kids)];
    const fig = document.createElement("div"); fig.className = "ff-amen-fig";
    fig.style.left = (amenX(apos) * vw()) + "px";
    const bub = document.createElement("div"); bub.className = "ff-amen-bub"; bub.textContent = "Amin!";
    const row = document.createElement("div"); row.className = "ff-amen-row";
    const els = people.map((e) => { const d = document.createElement("div"); d.className = "ff-amen-p"; d.innerHTML = `<div>${e}</div><div class="ff-amen-hands">🙏</div>`; row.appendChild(d); return d; });
    fig.appendChild(bub); fig.appendChild(row); layer.appendChild(fig);
    await animate(fig, [{ transform: "translateY(120%)", opacity: 0 }, { transform: "translateY(-6%)", opacity: 1, offset: 0.7 }, { transform: "translateY(0)", opacity: 1 }], { duration: 380, easing: "ease-out", fill: "forwards" });
    if (dead) return;
    animate(bub, [{ transform: "scale(0)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }], { duration: 300, fill: "backwards" });
    els.forEach((d, i) => animate(d, [{ transform: "rotate(0)" }, { transform: "rotate(7deg) translateY(4%)" }, { transform: "rotate(0)" }, { transform: "rotate(-6deg) translateY(3%)" }, { transform: "rotate(0)" }], { duration: 1500, delay: i * 90 }));
    for (let i = 0; i < 6; i++) { const e = document.createElement("div"); e.className = "ff-p"; e.textContent = "✨"; e.style.fontSize = ri(16, 26) + "px"; layer.appendChild(e); const x0 = parseFloat(fig.style.left) + rnd(0, 140); animate(e, [{ transform: `translate(${x0}px,${vh() * 0.8}px)`, opacity: 1 }, { transform: `translate(${x0 + rnd(-30, 30)}px,${vh() * 0.5}px)`, opacity: 0 }], { duration: rnd(1200, 2000), delay: rnd(0, 600), fill: "forwards" }); }
    await sleep(2200); if (dead) return;
    await animate(layer, [{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: "forwards" });
    if (amenClean === clean) amenClean = null;
    clean();
  }

  // ------------------------------------------------------------
  //  🙌 Seru Nama Tuhan (book193): beberapa orang (pria/wanita/tua/anak) mengangkat tangan di bawah layar, gelembung "O Tuhan Yesus!" bergantian
  //  (kolom teks efek = kalimat serunya), cahaya keemasan lembut + kilau naik. ~9 detik. Kecil & transparan, tulisan di belakang tetap terbaca.
  // ------------------------------------------------------------
  async function callLord(text) {
    const layer = makeLayer();
    let dead = false;
    const clean = register(layer, () => { dead = true; });
    const W = vw(), H = vh();
    const label = text || "O Tuhan Yesus!";
    const glow = document.createElement("div"); glow.className = "ff-cl-glow"; layer.appendChild(glow);
    animate(glow, [{ opacity: 0 }, { opacity: 1 }], { duration: 1200, fill: "forwards" });
    const pool = shuffle(["👨", "👩", "👴", "👵", "🧒", "👧", "👦", "🧑"]);
    const n = 6;
    const els = [];
    for (let i = 0; i < n; i++) {
      const d = document.createElement("div"); d.className = "ff-cl-p";
      d.style.left = (W * (0.07 + (0.86 * i) / (n - 1)) - 40 + rnd(-12, 12)) + "px";
      d.innerHTML = `<div class="ff-cl-hands">🙌</div><div>${pool[i]}</div>`;
      layer.appendChild(d); els.push(d);
      animate(d, [{ transform: "translateY(120%)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], { duration: 500, delay: i * 220, easing: "ease-out", fill: "both" });
      try { d.firstChild.animate([{ transform: "translateY(0)" }, { transform: "translateY(-8%)" }, { transform: "translateY(0)" }], { duration: rnd(1100, 1600), iterations: Infinity, delay: 1200 + i * 120 }); } catch (e) { /* abaikan */ }
    }
    await sleep(1500); if (dead) return;
    const order = shuffle(els.slice());
    for (let k = 0; k < 4; k++) {
      const who = order[k % order.length];
      const b = document.createElement("div"); b.className = "ff-amen-bub"; b.textContent = label; b.style.cssText = `position:absolute;white-space:nowrap;left:${parseFloat(who.style.left) - 20}px;bottom:${vh() * 0.02 + Math.min(vw(), vh()) * 0.17}px`;
      layer.appendChild(b);
      b.style.left = Math.max(4, Math.min(vw() - b.offsetWidth - 4, parseFloat(who.style.left) + 40 - b.offsetWidth / 2)) + "px"; // pusatkan di atas orangnya
      animate(b, [{ transform: "scale(0)", opacity: 0 }, { transform: "scale(1.1)", opacity: 1, offset: 0.3 }, { transform: "scale(1)", opacity: 1, offset: 0.85 }, { transform: "scale(1)", opacity: 0 }], { duration: 2000, fill: "forwards" });
      for (let q = 0; q < 4; q++) { const e = document.createElement("div"); e.className = "ff-p"; e.textContent = pick(["✨", "⭐", "🌟"]); e.style.fontSize = ri(16, 28) + "px"; layer.appendChild(e); const x0 = parseFloat(who.style.left) + rnd(0, 60); animate(e, [{ transform: `translate(${x0}px,${H * 0.85}px)`, opacity: 1 }, { transform: `translate(${x0 + rnd(-40, 40)}px,${H * 0.45}px)`, opacity: 0 }], { duration: rnd(1800, 2800), delay: rnd(0, 800), fill: "forwards" }); }
      await sleep(1500); if (dead) return;
    }
    await sleep(1200); if (dead) return;
    await animate(layer, [{ opacity: 1 }, { opacity: 0 }], { duration: 900, fill: "forwards" });
    clean();
  }

  // ------------------------------------------------------------
  //  ☀️ Matahari (book193): TANPA SUARA. Bagian atas layar menjadi lebih terang -- cahaya matahari bergeser pelan, sinar berayun, kilauan
  //  berkedip -- dan tulisan tampak TIMBUL 3D keemasan (hanya warna & bayangan; isi tulisan tidak berubah). Sekilas (~10 detik) lalu kembali normal.
  // ------------------------------------------------------------
  async function sun() {
    const layer = makeLayer();
    layer.style.mixBlendMode = "screen"; // book194: benar-benar MENERANGKAN isi layar (ayat/kidung/PDF/YouTube) di belakangnya
    let dead = false;
    const clean = register(layer, () => { dead = true; document.body.classList.remove("fx-sun", "fx-sun-out"); });
    document.body.classList.add("fx-sun");
    const W = vw(), H = vh();
    const glow = document.createElement("div"); glow.className = "ff-sun-glow"; layer.appendChild(glow);
    const rays = document.createElement("div"); rays.className = "ff-sun-rays"; layer.appendChild(rays);
    animate(glow, [{ opacity: 0 }, { opacity: 1 }], { duration: 1200, fill: "forwards" });
    animate(rays, [{ opacity: 0 }, { opacity: 0.9 }], { duration: 1500, fill: "forwards" });
    try { glow.animate([{ transform: "translateX(0)" }, { transform: `translateX(${W * 0.75}px)` }], { duration: 5500, direction: "alternate", iterations: Infinity, easing: "ease-in-out" }); } catch (e) { /* abaikan */ }
    try { rays.animate([{ transform: "rotate(-5deg)" }, { transform: "rotate(5deg)" }], { duration: 4000, direction: "alternate", iterations: Infinity, easing: "ease-in-out" }); } catch (e) { /* abaikan */ }
    for (let i = 0; i < 16; i++) {
      const g = document.createElement("div"); g.className = "ff-sun-glint"; g.style.setProperty("--s", ri(12, 30) + "px");
      g.style.left = rnd(0, W) + "px"; g.style.top = rnd(0, H * 0.5) + "px"; layer.appendChild(g);
      try { g.animate([{ opacity: 0, transform: "scale(.3) rotate(0)" }, { opacity: 1, transform: "scale(1) rotate(45deg)" }, { opacity: 0, transform: "scale(.3) rotate(90deg)" }], { duration: rnd(1400, 2600), iterations: Infinity, delay: rnd(0, 2500) }); } catch (e) { /* abaikan */ }
    }
    await sleep(10000); if (dead) return;
    document.body.classList.remove("fx-sun"); document.body.classList.add("fx-sun-out");
    await animate(layer, [{ opacity: 1 }, { opacity: 0 }], { duration: 1200, fill: "forwards" });
    clean();
  }

  // ------------------------------------------------------------
  //  ✨ Tulisan TIMBUL (book194): kata besar (AMIN / HALELUYA / O TUHAN YESUS) yang menumpang DI ATAS isi layar apa pun -- ayat, kidung, PDF,
  //  video YouTube -- tanpa menutupinya:
  //   (1) lapisan WARNA (mix-blend-mode: multiply): huruf-huruf yang kena bentuk kata itu berubah warna (putih -> emas/biru/merah muda),
  //       sehingga kalau dibaca tampak tulisan besar "AMIN" dari perbedaan warna, sementara tulisan aslinya tetap terbaca;
  //   (2) lapisan SILAU 3D: kata timbul bertumpuk bayangan + kilat cahaya yang menyapu (seperti efek Matahari), samar tapi terlihat
  //       juga di latar gelap. Tanpa suara. ~5 detik. Kolom teks efek (Studio) bisa mengganti katanya.
  // ------------------------------------------------------------
  // book195 -- gaya tulisan timbul bisa diatur operator: warna tiap kata, font, jumlah kedip (bawaan 3), tahan sampai Hentikan.
  function hexMix(h, to, k) {
    const p = (x) => parseInt(x, 16), a = /^#?([0-9a-f]{6})$/i.exec(String(h || ""));
    if (!a) return h;
    const c = a[1], t = /^#?([0-9a-f]{6})$/i.exec(to)[1];
    const m = (i) => Math.round(p(c.substr(i, 2)) * (1 - k) + p(t.substr(i, 2)) * k).toString(16).padStart(2, "0");
    return "#" + m(0) + m(2) + m(4);
  }
  const WORD_DEFAULT_COLOR = { "word-amen": "#ffc83d", "word-haleluya": "#7fd0ff", "word-lord": "#ff9d8a", "word-puji": "#7ee8a2", "word-custom": "#c9a0ff" };
  function getWordStyle() {
    let o = {}; try { o = JSON.parse(localStorage.getItem(LS_PREFIX + "wordstyle") || "{}") || {}; } catch (e) { o = {}; }
    return { colors: Object.assign({}, WORD_DEFAULT_COLOR, o.colors || {}), font: o.font || "", blinks: Math.max(1, Math.min(9, Number(o.blinks) || 3)), hold: !!o.hold, size: Math.max(30, Math.min(100, Number(o.size) || 100)) };
  }
  function setWordStyle(st) { try { localStorage.setItem(LS_PREFIX + "wordstyle", JSON.stringify(st)); } catch (e) { /* abaikan */ } }
  const WORDS = {
    "word-amen": { t: "AMIN", a: "#fff3b0", b: "#ffc83d", c: "#e08a00", sh: "#b36b00", glow: "#ffd23f" },
    "word-haleluya": { t: "HALELUYA", a: "#e8f8ff", b: "#7fd0ff", c: "#2f8fe0", sh: "#1d5fa8", glow: "#8fd8ff" },
    "word-lord": { t: "O TUHAN YESUS", a: "#ffe3dc", b: "#ff9d8a", c: "#e0584a", sh: "#a8332a", glow: "#ffb3a3" },
    "word-puji": { t: "PUJI TUHAN", a: "#e6ffef", b: "#7ee8a2", c: "#2fae62", sh: "#1b7040", glow: "#9af0bb" },
    "word-custom": { t: "", a: "#f1e6ff", b: "#c9a0ff", c: "#8a52d6", sh: "#5a2f9c", glow: "#d9baff" },
  };
  async function wordGlow(id, text, wst) {
    let P = WORDS[id]; if (!P) return;
    const st = wst || getWordStyle();
    const base = (st.colors && st.colors[id]) || WORD_DEFAULT_COLOR[id];
    P = Object.assign({}, P, { a: hexMix(base, "#ffffff", 0.6), b: base, c: hexMix(base, "#000000", 0.25), sh: hexMix(base, "#000000", 0.5), glow: hexMix(base, "#ffffff", 0.25) });
    const FAM = st.font ? st.font + ',"Arial Black","Impact",system-ui,sans-serif' : '"Arial Black","Impact",system-ui,sans-serif';
    const word = String(text || P.t).toUpperCase().trim();
    if (!word) return; // CUSTOM tanpa tulisan: tidak ada yang ditampilkan
    const W = vw(), H = vh();
    let lines = [word];
    if (word.length > 8 && word.indexOf(" ") > 0) { // dua baris di spasi yang paling dekat tengah
      let best = -1; for (let i = 0; i < word.length; i++) if (word[i] === " " && (best < 0 || Math.abs(i - word.length / 2) < Math.abs(best - word.length / 2))) best = i;
      if (best > 0) lines = [word.slice(0, best), word.slice(best + 1)];
    }
    try { if (st.font && document.fonts && document.fonts.load) await Promise.race([document.fonts.load("900 100px " + st.font), sleep(1200)]); } catch (e) { /* font tidak ada -- pakai cadangan */ }
    const FONT = "900 100px/1.02 " + FAM;
    const probe = document.createElement("span"); probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;letter-spacing:.04em;font:${FONT}`; document.body.appendChild(probe);
    let maxW = 1; lines.forEach((l) => { probe.textContent = l; maxW = Math.max(maxW, probe.getBoundingClientRect().width); }); probe.remove();
    const fs = Math.max(24, Math.min((W * 0.9) / maxW * 100, (H * 0.55) / (lines.length * 1.02)) * ((st.size || 100) / 100)); // book198: ukuran 30-100% dari yang paling besar yang muat
    const tint = makeLayer(); tint.style.mixBlendMode = "multiply"; tint.style.opacity = "0";
    const glare = makeLayer(); glare.style.opacity = "0";
    let dead = false;
    const c1 = register(tint, () => { dead = true; });
    const c2 = register(glare);
    const mk = (layer, css) => { const d = document.createElement("div"); d.style.cssText = `position:absolute;left:50%;top:47%;transform:translate(-50%,-50%);text-align:center;white-space:nowrap;letter-spacing:.04em;font:900 ${fs}px/1.02 ${FAM};${css}`; d.innerHTML = lines.map(esc).join("<br>"); layer.appendChild(d); return d; };
    mk(tint, `background:linear-gradient(180deg,${P.a},${P.b} 50%,${P.c});-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:${P.b}`);
    const ex = mk(glare, `color:transparent;text-shadow:.012em .012em 0 ${P.b}cc,.024em .024em 0 ${P.c}cc,.036em .036em 0 ${P.sh}cc,.06em .07em .06em #0008;filter:drop-shadow(0 0 .05em ${P.glow})`);
    const sh = mk(glare, `background:linear-gradient(105deg,transparent 38%,#fff 50%,transparent 62%) 130% 0/300% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent`);
    animate(tint, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: "forwards" });
    animate(glare, [{ opacity: 0 }, { opacity: 0.6 }], { duration: 500, fill: "forwards" });
    [ex, sh].forEach((el) => animate(el, [{ transform: "translate(-50%,-50%) scale(.94)" }, { transform: "translate(-50%,-50%) scale(1.02)" }, { transform: "translate(-50%,-50%) scale(1)" }], { duration: 900, easing: "ease-out" }));
    animate(tint.firstChild, [{ transform: "translate(-50%,-50%) scale(.94)" }, { transform: "translate(-50%,-50%) scale(1.02)" }, { transform: "translate(-50%,-50%) scale(1)" }], { duration: 900, easing: "ease-out" });
    const sweep = () => { try { sh.animate([{ backgroundPosition: "130% 0" }, { backgroundPosition: "-30% 0" }], { duration: 1500, easing: "ease-in-out" }); } catch (e) { /* abaikan */ } };
    await sleep(500); if (dead) return;
    for (let i = 0; i < st.blinks; i++) { sweep(); await sleep(1750); if (dead) return; } // kedip (kilat menyapu) sebanyak N kali, bawaan 3
    if (st.hold) return; // "tahan": tetap tampil sampai ⏹ Hentikan (atau efek lain)
    await Promise.all([animate(tint, [{ opacity: 1 }, { opacity: 0 }], { duration: 800, fill: "forwards" }), animate(glare, [{ opacity: 0.6 }, { opacity: 0 }], { duration: 800, fill: "forwards" })]);
    c1(); c2();
  }

  // ------------------------------------------------------------
  //  🚂🐴🚗🚁✈️🎈 KENDARAAN (book201, permintaan operator)
  //  Di darat: kereta api (berasap), kereta kuda, mobil -- berjalan dari KIRI ke kanan lalu BALIK (bolak-balik) di dasar layar dengan tulisan
  //  "Berjalan bersama Yesus". Di udara: helikopter, pesawat (menarik spanduk), balon udara -- mulai dari KANAN, bolak-balik, tulisan
  //  "Terbang bersama Tuhan Yesus". Kolom teks Panel Efek bisa mengganti tulisannya. Suara kendaraan disintesis (tanpa berkas), ikut bergeser kiri-kanan
  //  (stereo) & mengeras saat lewat tengah; bisa di-MUTE per kendaraan dan sekaligus (bawaan: suara NYALA). Kecil & transparan -- tulisan di belakang
  //  tetap terbaca. Opsi (jumlah lintasan, kecepatan, terus sampai Hentikan, suara per kendaraan) di Panel Efek > "🚂 Kendaraan".
  // ------------------------------------------------------------
  const VEH_KEY = "vehicle";
  const VEH_KINDS = ["train", "carriage", "car", "heli", "plane", "balloon", "minibus", "motor", "bus", "ship", "becak", "bike"]; // book206: + minibus hijau, motor, bus biru, kapal laut, becak, sepeda
  const VEH_LABEL = { train: "Kereta api", carriage: "Kereta kuda", car: "Mobil", heli: "Helikopter", plane: "Pesawat", balloon: "Balon udara", minibus: "Minibus", motor: "Motor", bus: "Bus", ship: "Kapal laut", becak: "Becak", bike: "Sepeda" };
  function getVehicleOpts() {
    let o = {}; try { o = JSON.parse(localStorage.getItem(LS_PREFIX + VEH_KEY) || "{}") || {}; } catch (e) { o = {}; }
    const sound = {}; VEH_KINDS.forEach((k) => { sound[k] = !(o.sound && o.sound[k] === false); }); // bawaan: SEMUA suara nyala
    let muted = false; try { muted = localStorage.getItem(LS_PREFIX + "vmuted") === "1"; } catch (e) { muted = false; }
    return { sound, trips: Math.max(1, Math.min(8, Math.round(Number(o.trips)) || (o.trips === 0 || o.trips === "0" ? 1 : 2))), speed: /^(slow|mid|fast)$/.test(o.speed) ? o.speed : "mid", loop: !!o.loop, muted };
  }
  function setVehicleOpts(o) { try { localStorage.setItem(LS_PREFIX + VEH_KEY, JSON.stringify({ sound: o.sound, trips: o.trips, speed: o.speed, loop: !!o.loop })); } catch (e) { /* abaikan */ } }

  // --- suara: satu "master" supaya bisa di-mute langsung (setVMute) ---
  let vMaster = null, vMuted = false, vNoiseBuf = null;
  function vMasterNode() {
    const c = ctx();
    if (!vMaster) { vMaster = c.createGain(); vMaster.connect(dest()); }
    vMaster.gain.value = vMuted ? 0 : 1;
    return vMaster;
  }
  function setVMute(on) {
    vMuted = !!on;
    try { localStorage.setItem(LS_PREFIX + "vmuted", vMuted ? "1" : "0"); } catch (e) { /* abaikan */ }
    try { if (vMaster) vMaster.gain.value = vMuted ? 0 : 1; } catch (e) { /* abaikan */ }
  }
  function noiseBuf(c) {
    if (vNoiseBuf && vNoiseBuf.sampleRate === c.sampleRate) return vNoiseBuf;
    const len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    vNoiseBuf = b; return b;
  }
  // 1 letupan derau berfilter (chug / clip-clop / whoosh)
  function vBurst(c, bus, t, dur, vol, freq, q, type) {
    const src = c.createBufferSource(); src.buffer = noiseBuf(c);
    const f = c.createBiquadFilter(); f.type = type || "bandpass"; f.frequency.value = freq; f.Q.value = q || 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.02, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(bus);
    src.start(t, Math.random() * 1.2, dur + 0.05);
  }
  function vThud(c, bus, t, freq, dur, vol) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * 0.6), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }
  function startVehicleSound(kind) {
    const c = ctx();
    const bus = c.createGain(); bus.gain.value = 0.6;
    let pan = null; try { pan = c.createStereoPanner ? c.createStereoPanner() : null; } catch (e) { pan = null; }
    if (pan) { bus.connect(pan); pan.connect(vMasterNode()); } else bus.connect(vMasterNode());
    const stops = [];
    const loopNoise = (freq, type, vol, q) => { const s = c.createBufferSource(); s.buffer = noiseBuf(c); s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7; const g = c.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(bus); s.start(); stops.push(() => { try { s.stop(); } catch (e) { /* abaikan */ } }); return { f, g }; };
    const loopOsc = (type, freq, lp, vol) => { const o = c.createOscillator(); o.type = type; o.frequency.value = freq; const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp; const g = c.createGain(); g.gain.value = vol; o.connect(f); f.connect(g); g.connect(bus); o.start(); stops.push(() => { try { o.stop(); } catch (e) { /* abaikan */ } }); return { o, g }; };
    let next = c.currentTime + 0.05, step = 0, interval = 0, pattern = null, eng = null;
    if (kind === "train") { interval = 0.3125; pattern = (t, n) => { vBurst(c, bus, t, 0.1, 0.55, 450, 0.7); vThud(c, bus, t, 68, 0.12, 0.5); if (n % 4 === 3) vBurst(c, bus, t + 0.13, 0.2, 0.22, 3000, 0.8); }; }
    else if (kind === "carriage") { interval = 0.58; pattern = (t) => { [[0, 2200, 900], [0.14, 1200, 520], [0.29, 2200, 900], [0.43, 1200, 520]].forEach(([d, f, th]) => { vBurst(c, bus, t + d, 0.05, 0.5, f, 1.2); vThud(c, bus, t + d, th * 0.4, 0.05, 0.35); }); }; }
    else if (kind === "heli") { interval = 0.0909; pattern = (t) => { vBurst(c, bus, t, 0.07, 0.55, 350, 0.7, "lowpass"); vThud(c, bus, t, 52, 0.08, 0.4); }; loopNoise(900, "bandpass", 0.05, 0.6); }
    else if (kind === "balloon") { interval = 3.2; pattern = (t) => { vBurst(c, bus, t, 1.1, 0.3, 1100, 0.6); }; loopNoise(400, "lowpass", 0.03, 0.5); }
    else if (kind === "car") { eng = loopOsc("sawtooth", 58, 320, 0.2); const e2 = loopOsc("square", 29, 200, 0.1); stops.push(() => {}); eng.o2 = e2.o; }
    else if (kind === "plane") { loopNoise(700, "lowpass", 0.22, 0.5); eng = loopOsc("sawtooth", 95, 260, 0.08); }
    // book206: suara kendaraan baru
    else if (kind === "minibus") { eng = loopOsc("sawtooth", 46, 280, 0.2); const e2 = loopOsc("square", 23, 180, 0.12); eng.o2 = e2.o; }
    else if (kind === "motor") { interval = 0.11; pattern = (t) => { vBurst(c, bus, t, 0.06, 0.4, 260, 0.9, "lowpass"); vThud(c, bus, t, 90, 0.05, 0.28); }; eng = loopOsc("sawtooth", 130, 520, 0.07); }
    else if (kind === "bus") { eng = loopOsc("sawtooth", 38, 240, 0.24); const e2 = loopOsc("square", 19, 160, 0.14); eng.o2 = e2.o; loopNoise(300, "lowpass", 0.04, 0.5); }
    else if (kind === "ship") { interval = 0.9; pattern = (t) => { vThud(c, bus, t, 46, 0.4, 0.4); }; loopNoise(500, "lowpass", 0.05, 0.4); eng = loopOsc("sawtooth", 34, 150, 0.1); }
    else if (kind === "becak") { interval = 0.16; pattern = (t, n) => { vBurst(c, bus, t, 0.03, 0.35, 3200, 2.2, "bandpass"); if (n % 2 === 0) vBurst(c, bus, t, 0.05, 0.12, 900, 0.8); }; }
    else if (kind === "bike") { interval = 0.14; pattern = (t) => { vBurst(c, bus, t, 0.025, 0.3, 3800, 2.5, "bandpass"); }; loopNoise(1500, "bandpass", 0.015, 0.6); }
    const timer = setInterval(() => {
      if (!pattern) return;
      while (next < c.currentTime + 0.3) { pattern(next, step++); next += interval; }
    }, 90);
    function whistle() { // peluit kereta / klakson mobil
      const t = c.currentTime;
      if (kind === "train") {
        [740, 932].forEach((fq) => { const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); o.type = "sawtooth"; o.frequency.setValueAtTime(fq, t); lp.type = "lowpass"; lp.frequency.value = 2400;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.08); g.gain.setValueAtTime(0.16, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
          o.connect(lp); lp.connect(g); g.connect(bus); o.start(t); o.stop(t + 1.2); });
      } else if (kind === "bike" || kind === "becak") { // book206: bel sepeda "kring-kring"
        [0, 0.16, 0.32].forEach((d) => { [2093, 2637].forEach((fq) => { const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = fq;
          g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.13, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.28);
          o.connect(g); g.connect(bus); o.start(t + d); o.stop(t + d + 0.3); }); });
      } else if (kind === "ship") { // book206: sirine kapal (nada rendah panjang)
        [[98, 0], [147, 0]].forEach(([fq, d]) => { const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); o.type = "sawtooth"; o.frequency.setValueAtTime(fq, t + d); lp.type = "lowpass"; lp.frequency.value = 700;
          g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.22, t + d + 0.15); g.gain.setValueAtTime(0.22, t + d + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 2.3);
          o.connect(lp); lp.connect(g); g.connect(bus); o.start(t + d); o.stop(t + d + 2.4); });
      } else if (kind === "bus") { // book206: klakson bus (2 nada, lebih berat dari mobil)
        [0, 0.5].forEach((d) => { [262, 330].forEach((fq) => { const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); o.type = "square"; o.frequency.value = fq; lp.type = "lowpass"; lp.frequency.value = 1100;
          g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.14, t + d + 0.03); g.gain.setValueAtTime(0.14, t + d + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.38);
          o.connect(lp); lp.connect(g); g.connect(bus); o.start(t + d); o.stop(t + d + 0.42); }); });
      } else if (kind === "motor") { // book206: klakson motor "tin-tin"
        [0, 0.2].forEach((d) => { const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); o.type = "square"; o.frequency.value = 700; lp.type = "lowpass"; lp.frequency.value = 2000;
          g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.1, t + d + 0.02); g.gain.setValueAtTime(0.1, t + d + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.14);
          o.connect(lp); lp.connect(g); g.connect(bus); o.start(t + d); o.stop(t + d + 0.18); });
      } else if (kind === "car" || kind === "minibus") {
        [0, 0.28].forEach((d) => { [440, 554].forEach((fq) => { const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); o.type = "square"; o.frequency.value = fq; lp.type = "lowpass"; lp.frequency.value = 1500;
          g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.12, t + d + 0.02); g.gain.setValueAtTime(0.12, t + d + 0.16); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.2);
          o.connect(lp); lp.connect(g); g.connect(bus); o.start(t + d); o.stop(t + d + 0.25); }); });
      }
    }
    return {
      honk: whistle,
      update(panV, near) {
        try { if (pan) pan.pan.value = panV; bus.gain.value = 0.25 + 0.75 * near; if (eng) { const base = { car: 52, minibus: 42, bus: 34, ship: 32, motor: 120 }[kind] || 90; eng.o.frequency.value = base + (kind === "ship" ? 3 : kind === "motor" ? 40 : 22) * near; } } catch (e) { /* abaikan */ }
      },
      stop() { clearInterval(timer); stops.forEach((f) => f()); try { bus.disconnect(); if (pan) pan.disconnect(); } catch (e) { /* abaikan */ } },
    };
  }

  // --- gambar (SVG sederhana) ---
  const SVG_WHEEL = (x, y, r, color) => `<g transform="translate(${x} ${y})"><g class="ff-vw"><circle r="${r}" fill="${color || "#4a4a4a"}" stroke="#b5b5b5" stroke-width="1.5"/><circle r="${r * 0.36}" fill="#9a9a9a"/><path d="M${-r + 2} 0H${r - 2}M0 ${-r + 2}V${r - 2}M${-r * 0.7} ${-r * 0.7}L${r * 0.7} ${r * 0.7}M${r * 0.7} ${-r * 0.7}L${-r * 0.7} ${r * 0.7}" stroke="#bdbdbd" stroke-width="1.6"/></g></g>`;
  const VEHICLES = {
    train: { ratio: 100 / 664, wf: 1.0, ground: true, label: "Berjalan bersama Yesus", anchor: [91.6, 10], smoke: "train", // book202: lokomotif + 5 GERBONG
      svg: `<svg viewBox="0 0 664 100" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<g transform="translate(${i * 108} 0)"><rect x="4" y="24" width="98" height="48" rx="6" fill="${["#3b6ea8", "#2f8f6b", "#c98a2b", "#7a4fa3", "#3b6ea8"][i]}"/><rect x="4" y="64" width="98" height="8" fill="#00000040"/>${[12, 40, 68].map((x) => `<rect x="${x}" y="32" width="20" height="16" rx="2" fill="#dff1ff"/>`).join("")}<rect x="102" y="52" width="8" height="4" fill="#bdbdbd"/>${SVG_WHEEL(26, 78, 10)}${SVG_WHEEL(82, 78, 10)}</g>`).join("")}<g transform="translate(548 0)"><rect x="0" y="40" width="84" height="32" rx="6" fill="#b3261e"/><rect x="0" y="24" width="32" height="48" rx="4" fill="#8f1d17"/><rect x="6" y="30" width="18" height="14" rx="2" fill="#dff1ff"/><rect x="-4" y="20" width="40" height="6" rx="3" fill="#6a6a6a"/><rect x="58" y="22" width="12" height="20" fill="#6a6a6a"/><path d="M53 22h22l-3-9h-16z" fill="#6a6a6a"/><circle cx="42" cy="40" r="7" fill="#c8a24a"/><path d="M84 72l24 0-13-22h-11z" fill="#9a9a9a"/><circle cx="84" cy="52" r="5" fill="#ffe27a"/>${SVG_WHEEL(16, 78, 14)}${SVG_WHEEL(52, 78, 14)}${SVG_WHEEL(78, 82, 8)}</g></svg>` },
    carriage: { ratio: 110 / 300, wf: 0.4, ground: true, label: "Berjalan bersama Yesus", anchor: [88, 78], smoke: "dust",
      svg: `<svg viewBox="0 0 300 110" aria-hidden="true"><path d="M14 38h132l-12-20h-108z" fill="#4e2410"/><rect x="20" y="40" width="120" height="38" fill="#7a3b1e"/><rect x="34" y="48" width="24" height="18" fill="#f3e6c4"/><rect x="72" y="48" width="24" height="18" fill="#f3e6c4"/><rect x="140" y="62" width="76" height="4" fill="#4e2410"/>${SVG_WHEEL(52, 90, 18, "#5a4630")}${SVG_WHEEL(118, 90, 18, "#5a4630")}<ellipse cx="228" cy="64" rx="34" ry="19" fill="#8b5a2b"/><path d="M250 52L272 24l14 6-18 28z" fill="#8b5a2b"/><path d="M272 24l24 8-5 11-20-7z" fill="#7a4d22"/><path d="M262 28l-10 6 6 10z" fill="#3a2410"/><path d="M196 60q-16 8-12 30" stroke="#3a2410" stroke-width="5" fill="none" stroke-linecap="round"/>${[[210, 78], [220, 80], [240, 80], [250, 78]].map(([x, y], i) => `<rect class="ff-leg ${i % 2 ? "b" : "a"}" x="${x}" y="${y}" width="6" height="26" rx="3" fill="#6d431d"/>`).join("")}</svg>` },
    car: { ratio: 90 / 220, wf: 0.32, ground: true, label: "Berjalan bersama Yesus", anchor: [6, 70], smoke: "car",
      svg: `<svg viewBox="0 0 220 90" aria-hidden="true"><path d="M10 58q0-14 14-16l24-4q10-18 30-20h50q18 2 28 20l26 6q12 4 12 14v14h-184z" fill="#d94a3d"/><path d="M62 40q8-14 22-16h44q14 2 22 16z" fill="#bfe4ff"/><path d="M104 24v16" stroke="#d94a3d" stroke-width="3"/><rect x="190" y="52" width="14" height="8" rx="3" fill="#ffe27a"/><rect x="8" y="56" width="10" height="8" rx="3" fill="#ffb199"/>${SVG_WHEEL(54, 74, 16)}${SVG_WHEEL(160, 74, 16)}</svg>` },
    heli: { ratio: 100 / 220, wf: 0.36, ground: false, label: "Terbang bersama Tuhan Yesus", banner: true,
      svg: `<svg viewBox="0 0 220 100" aria-hidden="true"><g transform="translate(220 0) scale(-1 1)"><rect class="ff-rotor" x="30" y="14" width="150" height="5" rx="2.5" fill="#c9c9c9"/><rect x="102" y="18" width="5" height="14" fill="#c9c9c9"/><ellipse cx="104" cy="56" rx="50" ry="26" fill="#2f6fb3"/><path d="M118 40q22 0 34 14l-34 8z" fill="#bfe4ff"/><rect x="144" y="52" width="66" height="8" rx="4" fill="#2f6fb3"/><path d="M200 54l12-20 6 4-6 18z" fill="#245a93"/><circle class="ff-prop" cx="212" cy="46" r="9" fill="none" stroke="#c9c9c9" stroke-width="2.5" stroke-dasharray="6 4"/><path d="M70 86h74M82 80v8M132 80v8" stroke="#c9c9c9" stroke-width="4" stroke-linecap="round"/></g></svg>` },
    plane: { ratio: 100 / 250, wf: 0.4, ground: false, label: "Terbang bersama Tuhan Yesus", banner: true,
      svg: `<svg viewBox="0 0 250 100" aria-hidden="true"><path d="M8 52q4-18 40-20h120q40 2 56 18-16 18-56 18h-120q-36-2-40-16z" fill="#f4f4f4" stroke="#bbb" stroke-width="2"/><path d="M8 52l-4-26 30 8z" fill="#e0e0e0"/><path d="M84 50L52 6l24-2 52 44z" fill="#c8362b"/><path d="M92 62L60 94l24 2 48-30z" fill="#c8362b"/>${[70, 98, 126, 154, 182].map((x) => `<circle cx="${x}" cy="46" r="6" fill="#bfe4ff"/>`).join("")}<ellipse class="ff-prop" cx="246" cy="52" rx="3.5" ry="20" fill="#9a9a9a"/></svg>` },
    balloon: { ratio: 180 / 140, wf: 0.2, ground: false, label: "Terbang bersama Tuhan Yesus", hang: true,
      svg: `<svg viewBox="0 0 140 180" aria-hidden="true"><path d="M70 6C30 6 8 36 8 68c0 28 22 46 40 58h44c18-12 40-30 40-58C132 36 110 6 70 6z" fill="#e9573f"/><path d="M70 6C52 14 40 38 40 68c0 22 10 42 18 58h24c8-16 18-36 18-58 0-30-12-54-30-62z" fill="#ffd23f"/><path d="M70 6C62 22 58 44 58 68c0 22 4 42 8 58h8c4-16 8-36 8-58 0-24-4-46-12-62z" fill="#3b82c4"/><path d="M48 126l14 34M92 126l-14 34M70 126v34" stroke="#6b4a2a" stroke-width="2"/><rect x="52" y="158" width="36" height="20" rx="3" fill="#a8743a"/></svg>` },
    minibus: { ratio: 92 / 240, wf: 0.34, ground: true, label: "Berjalan bersama Yesus", anchor: [3, 74], smoke: "car", // book206: minibus hijau (mirip Isuzu Panther)
      svg: `<svg viewBox="0 0 240 92" aria-hidden="true"><path d="M10 70V30q0-8 10-8h126l30 24h48q8 0 8 10v14z" fill="#1f7a5a"/><rect x="26" y="17" width="112" height="4" rx="2" fill="#555"/><path d="M22 30h40v16H22zM68 30h40v16H68zM114 30h30l16 16h-46z" fill="#cfe9ff"/><path d="M66 28v42M112 28v42" stroke="#14513b" stroke-width="2"/><rect x="26" y="52" width="10" height="3" rx="1.5" fill="#14513b"/><rect x="72" y="52" width="10" height="3" rx="1.5" fill="#14513b"/><rect x="215" y="50" width="13" height="8" rx="3" fill="#ffe27a"/><rect x="222" y="60" width="10" height="6" fill="#2b2b2b"/><rect x="8" y="64" width="224" height="8" rx="3" fill="#14402f"/><circle cx="62" cy="72" r="21" fill="#0e2a20"/><circle cx="184" cy="72" r="21" fill="#0e2a20"/>${SVG_WHEEL(62, 72, 17)}${SVG_WHEEL(184, 72, 17)}</svg>` },
    motor: { ratio: 116 / 200, wf: 0.28, ground: true, label: "Berjalan bersama Yesus", anchor: [8, 82], smoke: "car", // book206: sepeda motor skutik biru-ungu-merah
      svg: `<svg viewBox="0 0 200 116" aria-hidden="true"><path d="M30 90L78 100V106L30 98z" fill="#2b2b2b"/><path d="M24 82Q28 54 60 50L96 48L108 68L100 92L62 94Z" fill="#2c6fc4"/><path d="M34 50Q62 38 102 44L98 54Q62 52 36 60Z" fill="#1c1c1c"/><path d="M94 62L126 76L132 98L98 96Z" fill="#d92b3a"/><path d="M118 60L136 30L150 34L142 80L124 80Z" fill="#5b3fa8"/><path d="M136 70Q152 60 170 76L166 82Q152 72 140 80Z" fill="#2c6fc4"/><path d="M146 36L152 94" stroke="#8a8a8a" stroke-width="5" stroke-linecap="round"/><path d="M134 30L130 14L148 11" stroke="#222" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M146 38l14 4-2 8-14-4z" fill="#ffe27a"/><circle cx="148" cy="11" r="3.5" fill="#222"/>${SVG_WHEEL(48, 94, 20, "#222")}${SVG_WHEEL(152, 94, 20, "#222")}<circle cx="48" cy="94" r="8" fill="#d92b3a"/><circle cx="152" cy="94" r="8" fill="#d92b3a"/></svg>` },
    bus: { ratio: 106 / 360, wf: 0.5, ground: true, label: "Berjalan bersama Yesus", anchor: [1.5, 76], smoke: "car", // book206: bus biru
      svg: `<svg viewBox="0 0 360 106" aria-hidden="true"><rect x="6" y="12" width="348" height="68" rx="10" fill="#1f63c9"/><path d="M6 52H354v8H6z" fill="#f2c21b"/><path d="M6 62H354v5H6z" fill="#e04a3a"/><rect x="22" y="22" width="40" height="24" rx="3" fill="#cfe9ff"/><rect x="68" y="22" width="40" height="24" rx="3" fill="#cfe9ff"/><rect x="114" y="22" width="40" height="24" rx="3" fill="#cfe9ff"/><rect x="160" y="22" width="40" height="24" rx="3" fill="#cfe9ff"/><rect x="206" y="22" width="40" height="24" rx="3" fill="#cfe9ff"/><rect x="256" y="20" width="28" height="56" rx="3" fill="#164a99"/><rect x="260" y="24" width="20" height="26" rx="2" fill="#cfe9ff"/><path d="M294 20h50q8 0 10 12v22h-60z" fill="#bfe4ff"/><path d="M294 20v34" stroke="#1f63c9" stroke-width="3"/><rect x="342" y="60" width="12" height="9" rx="3" fill="#ffe27a"/><rect x="4" y="76" width="352" height="8" rx="3" fill="#123a78"/><circle cx="80" cy="84" r="21" fill="#0c2b5c"/><circle cx="262" cy="84" r="21" fill="#0c2b5c"/>${SVG_WHEEL(80, 84, 17)}${SVG_WHEEL(262, 84, 17)}</svg>` },
    ship: { ratio: 146 / 400, wf: 0.6, ground: true, ship: true, spd: 0.75, label: "Berlayar bersama Yesus", anchor: [76, 8], smoke: "ship", // book206: kapal laut putih (kapal pesiar)
      svg: `<svg viewBox="0 0 400 146" aria-hidden="true"><circle cx="196" cy="22" r="9" fill="#f4f4f4" stroke="#cfcfcf"/><circle cx="168" cy="26" r="7" fill="#f4f4f4" stroke="#cfcfcf"/><rect x="286" y="12" width="34" height="40" rx="8" fill="#ececec" stroke="#cfcfcf"/><rect x="286" y="22" width="34" height="7" fill="#1aa3a3"/><rect x="108" y="32" width="176" height="20" rx="3" fill="#fafafa" stroke="#d6d6d6"/><rect x="72" y="50" width="248" height="22" rx="3" fill="#fafafa" stroke="#d6d6d6"/><rect x="40" y="70" width="312" height="22" rx="3" fill="#fafafa" stroke="#d6d6d6"/><rect x="108" y="46" width="176" height="3" fill="#1aa3a3"/><rect x="72" y="66" width="248" height="3" fill="#1aa3a3"/>${Array.from({ length: 14 }, (_, i) => `<rect x="${118 + i * 12}" y="38" width="8" height="6" rx="1" fill="#8fbbd9"/>`).join("")}${Array.from({ length: 19 }, (_, i) => `<rect x="${82 + i * 12.5}" y="56" width="8" height="6" rx="1" fill="#8fbbd9"/>`).join("")}${Array.from({ length: 6 }, (_, i) => `<rect x="${122 + i * 40}" y="80" width="26" height="9" rx="4.5" fill="#f08a24"/>`).join("")}<path d="M6 92H388Q396 92 392 98L362 126H38Q16 112 6 92z" fill="#fdfdfd" stroke="#d6d6d6"/><path d="M16 106H382L372 116H26z" fill="#1aa3a3" opacity=".9"/>${Array.from({ length: 24 }, (_, i) => `<circle cx="${34 + i * 14.5}" cy="99" r="2.4" fill="#8fbbd9"/>`).join("")}<path d="M0 128q10-8 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0V146H0z" fill="#2f89d0"/><path d="M0 136q10-6 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0V146H0z" fill="#1f6fb5"/></svg>` },
    becak: { ratio: 128 / 250, wf: 0.3, ground: true, spd: 0.7, label: "Berjalan bersama Yesus", // book206: becak (penumpang di depan, pengayuh di belakang)
      svg: `<svg viewBox="0 0 250 128" aria-hidden="true"><path d="M112 58Q116 22 170 18L212 24L206 58z" fill="#2b2b2b"/><path d="M112 58Q118 34 170 30" stroke="#555" stroke-width="2" fill="none"/><path d="M118 58H206L222 96H108z" fill="#2a7fc0"/><path d="M122 62H170L176 90H116z" fill="#c0602d"/><path d="M178 66H206L214 88H184z" fill="#e8c27a"/><path d="M62 100L100 92" stroke="#2a7fc0" stroke-width="5" stroke-linecap="round"/><path d="M100 50V94" stroke="#2a7fc0" stroke-width="5" stroke-linecap="round"/><path d="M94 48H108" stroke="#222" stroke-width="5" stroke-linecap="round"/><path d="M64 64L66 100" stroke="#2a7fc0" stroke-width="4"/><rect x="54" y="58" width="22" height="6" rx="3" fill="#222"/><circle cx="64" cy="36" r="8" fill="#e8b88a"/><path d="M52 56q0-18 12-20t14 10l8 12-10 8-6-6-8 4z" fill="#e8793a"/><rect class="ff-leg a" x="66" y="60" width="8" height="38" rx="4" fill="#3b4a8c"/><rect class="ff-leg b" x="66" y="60" width="8" height="38" rx="4" fill="#2f3b73"/><circle cx="84" cy="102" r="6" fill="#999"/>${SVG_WHEEL(60, 102, 22, "#222")}${SVG_WHEEL(190, 102, 22, "#222")}</svg>` },
    bike: { ratio: 126 / 200, wf: 0.24, ground: true, spd: 0.85, label: "Berjalan bersama Yesus", // book206: sepeda BMX merah-kuning
      svg: `<svg viewBox="0 0 200 126" aria-hidden="true"><path d="M44 96L72 56L136 52L84 94zM72 56L84 94M72 56L44 96M84 94L44 96" stroke="#a8222f" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M136 52L156 96" stroke="#f2b705" stroke-width="6" stroke-linecap="round"/><path d="M136 52L132 34" stroke="#222" stroke-width="5" stroke-linecap="round"/><path d="M118 30H148" stroke="#222" stroke-width="5" stroke-linecap="round"/><rect x="58" y="50" width="26" height="7" rx="3.5" fill="#222"/>${SVG_WHEEL(44, 96, 28, "#2a2a2a")}${SVG_WHEEL(156, 96, 28, "#2a2a2a")}<circle cx="84" cy="94" r="9" fill="#bdbdbd" stroke="#777" stroke-width="2"/><g transform="translate(84 94)"><g class="ff-vw"><path d="M0-15V15" stroke="#777" stroke-width="4" stroke-linecap="round"/><rect x="-6" y="-19" width="12" height="5" rx="2" fill="#222"/><rect x="-6" y="14" width="12" height="5" rx="2" fill="#222"/></g></g></svg>` },
  };

  async function vehicle(id, text, vopt) {
    const kind = { "veh-train": "train", "veh-carriage": "carriage", "veh-car": "car", "veh-heli": "heli", "veh-plane": "plane", "veh-balloon": "balloon", "veh-minibus": "minibus", "veh-motor": "motor", "veh-bus": "bus", "veh-ship": "ship", "veh-becak": "becak", "veh-bike": "bike" }[id];
    const D = VEHICLES[kind]; if (!D) return;
    const st = Object.assign({}, getVehicleOpts(), vopt || {});
    if (vopt && vopt.sound) st.sound = Object.assign({}, getVehicleOpts().sound, vopt.sound);
    const layer = makeLayer();
    let dead = false; const cleanups = [];
    const clean = register(layer, () => { dead = true; cleanups.forEach((f) => { try { f(); } catch (e) { /* abaikan */ } }); });
    const W = vw(), H = vh(), vm = Math.min(W, H);
    const vwPx = vm * D.wf, vhPx = vwPx * D.ratio;
    let roomIn = 0, roomOut = 0; // ruang di luar layar supaya tulisan ikut masuk/keluar utuh -- dihitung dari lebar tulisan (di bawah)
    const label = String(text || D.label).trim() || D.label;
    const startDir = D.ground ? 1 : -1;
    const topPx = D.ground ? null : (kind === "balloon" ? H * 0.06 : kind === "heli" ? H * 0.2 : H * 0.12);
    const mover = document.createElement("div");
    mover.className = "ff-v-mover";
    mover.style.cssText = `position:absolute;left:0;width:${vwPx}px;${D.ground ? "bottom:3vh;" : "top:" + topPx + "px;"}will-change:transform;`;
    const dirBox = document.createElement("div"); dirBox.className = "ff-v-dir"; dirBox.style.cssText = "position:relative;width:100%;";
    // dirBox = pembalik arah (scaleX); bobBox di dalamnya = goyangan naik-turun (animasi terpisah supaya tidak menimpa pembalik arah)
    dirBox.innerHTML = `<div class="ff-v-bob" style="position:relative">` + D.svg + (D.anchor ? `<span class="ff-v-anchor" style="position:absolute;left:${D.anchor[0]}%;top:${D.anchor[1]}%;width:1px;height:1px"></span>` : "") + `</div>`;
    const lab = document.createElement("div"); lab.className = "ff-v-label"; lab.textContent = label;
    mover.appendChild(dirBox); mover.appendChild(lab); layer.appendChild(mover);
    { const lw = lab.offsetWidth || 0; const sym = Math.max(0, (lw - vwPx) / 2) + 8; roomIn = D.banner ? 0 : sym; roomOut = D.banner ? lw + 24 : sym; } // spanduk ada DI BELAKANG kendaraan: tidak perlu ruang saat masuk, perlu saat keluar
    const svgEl = dirBox.querySelector("svg"); if (svgEl) svgEl.style.cssText = "display:block;width:100%;height:auto;overflow:visible;filter:drop-shadow(0 3px 4px #0004)";
    const place = (dir) => { // posisi tulisan menurut arah jalan
      lab.style.cssText = "";
      if (D.ground) lab.style.cssText = "position:absolute;left:50%;bottom:100%;transform:translateX(-50%);margin-bottom:6px;";
      else if (D.hang) lab.style.cssText = "position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:16px;";
      else lab.style.cssText = `position:absolute;top:30%;${dir > 0 ? "right:100%;margin-right:10px;" : "left:100%;margin-left:10px;"}`;
      lab.classList.toggle("rope", !!D.banner);
    };
    // animasi roda / baling-baling / kaki kuda
    dirBox.querySelectorAll(".ff-vw").forEach((w) => { try { w.animate([{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: kind === "train" ? 700 : 520, iterations: Infinity }); } catch (e) { /* abaikan */ } });
    dirBox.querySelectorAll(".ff-rotor").forEach((r) => { try { r.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(.12)" }, { transform: "scaleX(1)" }], { duration: 160, iterations: Infinity }); } catch (e) { /* abaikan */ } });
    dirBox.querySelectorAll(".ff-prop").forEach((r) => { try { r.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(.2)" }, { transform: "scaleY(1)" }], { duration: 90, iterations: Infinity }); } catch (e) { /* abaikan */ } });
    dirBox.querySelectorAll(".ff-leg").forEach((l) => { try { l.animate([{ transform: "rotate(-22deg)" }, { transform: "rotate(22deg)" }], { duration: 280, direction: "alternate", iterations: Infinity, delay: l.classList.contains("b") ? -280 : 0 }); } catch (e) { /* abaikan */ } });
    try { dirBox.firstChild.animate(D.ship ? [{ transform: "translateY(-3px) rotate(-.6deg)" }, { transform: "translateY(3px) rotate(.6deg)" }] : D.ground ? [{ transform: "translateY(0)" }, { transform: "translateY(-2px)" }, { transform: "translateY(0)" }] : [{ transform: "translateY(-8px)" }, { transform: "translateY(8px)" }], D.ship ? { duration: 1700, direction: "alternate", iterations: Infinity, easing: "ease-in-out" } : D.ground ? { duration: 140, iterations: Infinity } : { duration: 1900, direction: "alternate", iterations: Infinity, easing: "ease-in-out" }); } catch (e) { /* abaikan */ }
    // suara
    setVMute(st.muted); // bawaan tidak di-mute
    let snd = null;
    if (st.sound && st.sound[kind] !== false) { try { snd = startVehicleSound(kind); cleanups.push(() => snd.stop()); } catch (e) { snd = null; } }
    // asap / debu
    let smokeTimer = null;
    if (D.smoke) {
      const anchor = dirBox.querySelector(".ff-v-anchor");
      smokeTimer = setInterval(() => {
        if (!anchor || dead) return;
        const r = anchor.getBoundingClientRect();
        const big = D.smoke === "train" || D.smoke === "ship", dust = D.smoke === "dust";
        const p = document.createElement("div"); p.className = "ff-p";
        const sz = big ? rnd(16, 30) : dust ? rnd(8, 16) : rnd(7, 12);
        p.style.cssText = `width:${sz}px;height:${sz}px;border-radius:50%;background:${dust ? "rgba(190,160,110,.65)" : "rgba(235,235,235,.8)"};left:0;top:0;`;
        layer.appendChild(p);
        const dx = (cur.dir > 0 ? -1 : 1) * (big ? rnd(30, 90) : rnd(20, 50));
        const dy = big ? -rnd(70, 130) : dust ? -rnd(6, 16) : -rnd(10, 26);
        try { p.animate([{ transform: `translate(${r.left}px,${r.top}px) scale(.5)`, opacity: 0.9 }, { transform: `translate(${r.left + dx}px,${r.top + dy}px) scale(${big ? 2.4 : 1.8})`, opacity: 0 }], { duration: big ? 1900 : 1100, easing: "ease-out", fill: "forwards" }).finished.then(() => p.remove()).catch(() => p.remove()); } catch (e) { p.remove(); }
      }, D.smoke === "train" ? 170 : D.smoke === "ship" ? 360 : D.smoke === "dust" ? 220 : 380);
      cleanups.push(() => clearInterval(smokeTimer));
    }
    // posisi -> stereo & kerasnya suara
    const cur = { dir: startDir };
    let raf = 0;
    const tickPos = () => {
      if (dead) return;
      const r = mover.getBoundingClientRect(), cx = r.left + r.width / 2;
      if (snd) snd.update(Math.max(-1, Math.min(1, (cx / W) * 2 - 1)) * 0.85, 1 - Math.min(1, Math.abs(cx - W / 2) / (W / 2 + vwPx)));
      raf = requestAnimationFrame(tickPos);
    };
    raf = requestAnimationFrame(tickPos); cleanups.push(() => cancelAnimationFrame(raf));
    // lintasan bolak-balik
    const speed = ({ slow: W / 8, mid: W / 5.5, fast: W / 3.5 }[st.speed] || W / 5.5) * (D.spd || 1); // book206: kapal/becak/sepeda sedikit lebih pelan
    const total = st.loop ? Infinity : Math.max(1, st.trips);
    for (let i = 0; i < total && !dead; i++) {
      const dir = startDir * (i % 2 ? -1 : 1);
      cur.dir = dir;
      dirBox.style.transform = dir > 0 ? "scaleX(1)" : "scaleX(-1)";
      place(dir);
      const x0 = dir > 0 ? -vwPx - roomIn : W + roomIn, x1 = dir > 0 ? W + roomOut : -vwPx - roomOut;
      const dur = Math.abs(x1 - x0) / speed * 1000;
      if (snd) snd.honk();
      const a = mover.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], { duration: dur, easing: "linear", fill: "forwards" });
      try { await a.finished; } catch (e) { return; }
      if (dead) return;
      await sleep(250);
    }
    if (dead) return;
    await animate(layer, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: "forwards" });
    clean();
  }

  // ------------------------------------------------------------
  //  API
  // ------------------------------------------------------------

  // ------------------------------------------------------------
  //  🖼️ GAMBAR UPLOAD (book249, permintaan operator)
  //  Satu gambar yang di-upload SEKALI disimpan di perangkat (IndexedDB) -- sesudahnya cukup klik tombol 🖼️ lagi, tanpa upload ulang.
  //  Dipakai 2 tempat: (1) efek gambar memantul keliling layar (naik-turun, kiri-kanan) sampai ⏹ Hentikan,
  //  (2) gambar akhir saat Timer / Jam Target selesai (selain angka merah). Gambar bisa TEGAK LURUS atau BERPUTAR searah jarum jam.
  //  Gambar diperkecil otomatis (maks 800 px) dan transparansi PNG dipertahankan.
  // ------------------------------------------------------------
  const IMG_DB = "funfx_img_db", IMG_STORE = "img", IMG_KEY = "main", IMG_LS_FALLBACK = "funfx_img_fallback";
  const IMG_OPT_KEY = LS_PREFIX + "imgopts_v1", IMG_END_KEY = LS_PREFIX + "imgend_v1";
  let imgCache = ""; // dataURL gambar tersimpan (diisi imgGet; dibaca sinkron oleh getTimerEndFx)
  let imgLoaded = false;
  const imgListeners = [];
  function imgNotify() { imgListeners.forEach((f) => { try { f(imgCache); } catch (e) { /* abaikan */ } }); }
  function imgDb() {
    return new Promise((res, rej) => {
      try {
        const r = indexedDB.open(IMG_DB, 1);
        r.onupgradeneeded = () => { r.result.createObjectStore(IMG_STORE); };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
  }
  async function imgGet() {
    if (imgLoaded) return imgCache;
    try {
      const db = await imgDb();
      const v = await new Promise((res, rej) => { const q = db.transaction(IMG_STORE).objectStore(IMG_STORE).get(IMG_KEY); q.onsuccess = () => res(q.result || ""); q.onerror = () => rej(q.error); });
      db.close();
      if (v) { imgCache = v; imgLoaded = true; return v; }
    } catch (e) { /* IndexedDB tidak tersedia -- coba cadangan localStorage */ }
    try { imgCache = localStorage.getItem(IMG_LS_FALLBACK) || ""; } catch (e) { imgCache = ""; }
    imgLoaded = true;
    return imgCache;
  }
  async function imgSet(dataUrl) {
    imgCache = dataUrl || ""; imgLoaded = true;
    let ok = false;
    try {
      const db = await imgDb();
      await new Promise((res, rej) => { const t = db.transaction(IMG_STORE, "readwrite"); const st = t.objectStore(IMG_STORE); if (dataUrl) st.put(dataUrl, IMG_KEY); else st.delete(IMG_KEY); t.oncomplete = res; t.onerror = () => rej(t.error); });
      db.close(); ok = true;
    } catch (e) { /* pakai cadangan */ }
    try { if (!ok && dataUrl) localStorage.setItem(IMG_LS_FALLBACK, dataUrl); else localStorage.removeItem(IMG_LS_FALLBACK); } catch (e) { /* abaikan */ }
    imgNotify();
  }
  function fileToDataUrl(file, maxPx) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = () => rej(fr.error || new Error("baca berkas gagal"));
      fr.onload = () => {
        const im = new Image();
        im.onerror = () => rej(new Error("berkas bukan gambar"));
        im.onload = () => {
          try {
            const k = Math.min(1, maxPx / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
            const w = Math.max(1, Math.round((im.naturalWidth || 1) * k)), h = Math.max(1, Math.round((im.naturalHeight || 1) * k));
            const c = document.createElement("canvas"); c.width = w; c.height = h;
            c.getContext("2d").drawImage(im, 0, 0, w, h);
            const keepAlpha = /png|webp|gif|svg/i.test(file.type || "");
            res(keepAlpha ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.9));
          } catch (e) { rej(e); }
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function pickImageFile() {
    return new Promise((res) => {
      const inp = document.createElement("input");
      inp.type = "file"; inp.accept = "image/*"; inp.style.display = "none";
      inp.addEventListener("change", async () => {
        const f = inp.files && inp.files[0]; inp.remove();
        if (!f) { res(""); return; }
        try { const d = await fileToDataUrl(f, 800); await imgSet(d); res(d); } catch (e) { showStatus("⚠️ Gambar tidak bisa dibaca: " + (e && e.message ? e.message : e), false); res(""); }
      });
      document.body.appendChild(inp); inp.click();
    });
  }
  const IMG_DEFAULT = { size: 22, speed: 5, motion: "bounce", rotate: false, rot: "none", period: 6, zoom: false, zoomAmt: 40, zoomPeriod: 2, seconds: 0 };
  const IMG_END_DEFAULT = { on: false, size: 50, rotate: false, rot: "none", period: 6, pos: "center", dim: true, dimColor: "#000000", dimOpacity: 50, collapsed: false, seconds: 0, move: "still", speed: 5, zoom: false, zoomAmt: 40, zoomPeriod: 2 };
  // book250: arah putar -- "none" tegak / "cw" searah jarum jam / "ccw" berlawanan. Pengaturan lama (rotate:true) dibaca sebagai "cw".
  function normRot(o) { const r = o && o.rot; if (r === "cw" || r === "ccw") return r; return o && o.rotate ? "cw" : "none"; }
  function normZoom(o) { return { zoom: !!(o && o.zoom), zoomAmt: Math.min(70, Math.max(5, Number(o && o.zoomAmt) || 40)), zoomPeriod: Math.min(10, Math.max(0.5, Number(o && o.zoomPeriod) || 2)) }; }
  function readJson(k) { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) { return {}; } }
  function getImgOpts() { const o = Object.assign({}, IMG_DEFAULT, readJson(IMG_OPT_KEY)); o.size = Math.min(70, Math.max(5, Number(o.size) || 22)); o.speed = Math.min(10, Math.max(1, Number(o.speed) || 5)); o.period = Math.min(30, Math.max(1, Number(o.period) || 6)); o.seconds = Math.max(0, Number(o.seconds) || 0); o.rot = normRot(o); o.rotate = o.rot !== "none"; Object.assign(o, normZoom(o)); o.motion = o.motion === "gravity" ? "gravity" : "bounce"; return o; }
  function setImgOpts(o) { try { localStorage.setItem(IMG_OPT_KEY, JSON.stringify(Object.assign({}, getImgOpts(), o))); } catch (e) { /* abaikan */ } }
  function getImgEnd() { const o = Object.assign({}, IMG_END_DEFAULT, readJson(IMG_END_KEY)); o.size = Math.min(90, Math.max(5, Number(o.size) || 50)); o.period = Math.min(30, Math.max(1, Number(o.period) || 6)); o.seconds = Math.max(0, Number(o.seconds) || 0); o.rot = normRot(o); o.rotate = o.rot !== "none"; Object.assign(o, normZoom(o)); o.speed = Math.min(10, Math.max(1, Number(o.speed) || 5)); o.move = o.move === "bounce" || o.move === "gravity" ? o.move : "still"; o.on = !!o.on; o.collapsed = !!o.collapsed; o.dim = o.dim !== false; o.dimColor = /^#[0-9a-f]{6}$/i.test(String(o.dimColor)) ? String(o.dimColor) : "#000000"; o.dimOpacity = Math.min(90, Math.max(0, Number(o.dimOpacity) >= 0 && o.dimOpacity !== "" && o.dimOpacity != null ? Number(o.dimOpacity) : 50)); o.pos = o.pos === "top" || o.pos === "bottom" ? o.pos : "center"; return o; }
  function setImgEnd(o) { try { localStorage.setItem(IMG_END_KEY, JSON.stringify(Object.assign({}, getImgEnd(), o))); } catch (e) { /* abaikan */ } }
  // Payload untuk Timer / Jam Target (dibaca SINKRON oleh Studio saat menekan Mulai). null = tidak aktif / belum ada gambar.
  function getTimerEndFx() { const e = getImgEnd(); if (!e.on || !imgCache) return null; return { img: imgCache, size: e.size, rotate: e.rotate, rot: e.rot, period: e.period, pos: e.pos, dim: e.dim, dimColor: e.dimColor, dimOpacity: e.dimOpacity, seconds: e.seconds, move: e.move, speed: e.speed, zoom: e.zoom, zoomAmt: e.zoomAmt, zoomPeriod: e.zoomPeriod }; }

  // book250 -- mesin gerak gambar (dipakai efek memantul DAN gambar akhir timer).
  // o.motion: "still" (diam di tempat) | "bounce" (memantul keliling layar) | "gravity" (jatuh-mantul naik turun)
  // o.rot: "none" | "cw" | "ccw" ; o.zoom: membesar-mengecil berdenyut (zoomAmt %, zoomPeriod dtk) -- semuanya bisa jalan BERSAMAAN saat memantul.
  // Mengembalikan fungsi stop(). onEnd dipanggil bila berhenti sendiri (o.seconds).
  async function runImgMotion(layer, src, o, isDead, onEnd, fixedYPct) {
    const img = document.createElement("img");
    img.alt = ""; img.draggable = false; img.src = src;
    img.style.cssText = "position:absolute;left:0;top:0;max-width:none;will-change:transform;filter:drop-shadow(0 4px 8px #0006)";
    layer.appendChild(img);
    try { if (img.decode) await img.decode(); } catch (e) { /* lanjut saja */ }
    if (isDead()) return;
    const side = Math.max(40, Math.min(vw(), vh()) * (o.size / 100));
    const ar = (img.naturalWidth || 1) / (img.naturalHeight || 1);
    const w = ar >= 1 ? side : side * ar, h = ar >= 1 ? side / ar : side;
    img.style.width = w + "px"; img.style.height = h + "px";
    const rot = normRot(o), zm = normZoom(o), zAmp = zm.zoom ? zm.zoomAmt / 100 : 0;
    const sp = 140 + (Number(o.speed) || 5) * 70; // px per detik
    const mode = o.motion === "gravity" ? "gravity" : o.motion === "still" ? "still" : "bounce";
    const grav = mode === "gravity";
    // setengah lebar/tinggi memakai skala SAAT INI, dan jari-jari bila berputar, agar tidak terpotong di tepi layar
    const half = (sc) => { const ww = w * sc, hh = h * sc; return rot !== "none" ? [Math.hypot(ww, hh) / 2, Math.hypot(ww, hh) / 2] : [ww / 2, hh / 2]; };
    let W = vw(), H = vh();
    const h0 = half(1 + zAmp);
    let x = rnd(h0[0], Math.max(h0[0] + 1, W - h0[0])), y = grav ? h0[1] + 4 : rnd(h0[1], Math.max(h0[1] + 1, H - h0[1]));
    if (mode === "still") { x = W / 2; y = H * ((fixedYPct == null ? 50 : fixedYPct) / 100); }
    const dir = Math.random() < 0.5 ? -1 : 1;
    let vx = 0, vy = 0;
    if (grav) { vx = dir * sp * 0.7; vy = 0; }
    else if (mode === "bounce") { const a = rnd(0.5, 1.0); vx = dir * sp * Math.cos(a); vy = (Math.random() < 0.5 ? -1 : 1) * sp * Math.sin(a); }
    const G = 600 + (Number(o.speed) || 5) * 120; // gravitasi (px/s^2)
    const t0 = performance.now(); let last = t0, raf = 0, stopped = false;
    const step = (now) => {
      if (stopped || isDead()) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const el = (now - t0) / 1000;
      W = vw(); H = vh();
      const sc = zAmp ? 1 + zAmp * Math.sin((el / zm.zoomPeriod) * Math.PI * 2) : 1;
      const hf = half(sc), hx = hf[0], hy = hf[1];
      if (mode !== "still") {
        if (grav) vy += G * dt;
        x += vx * dt; y += vy * dt;
        if (x < hx) { x = hx; vx = Math.abs(vx); } else if (x > W - hx) { x = W - hx; vx = -Math.abs(vx); }
        if (y < hy) { y = hy; vy = Math.abs(vy); }
        else if (y > H - hy) { y = H - hy; vy = -Math.abs(vy) * (grav ? 0.92 : 1); if (grav && Math.abs(vy) < Math.sqrt(2 * G * H * 0.45)) vy = -Math.sqrt(2 * G * H * 0.55); } // gravitasi: tiap mantul dikasih tenaga lagi supaya terus naik-turun
      }
      const per = Math.max(1, Number(o.period) || 6);
      const ang = rot === "none" ? 0 : (((el / per) * 360) % 360) * (rot === "ccw" ? -1 : 1);
      img.style.opacity = mode === "still" ? String(Math.min(1, el / 0.45)) : "1";
      img.style.transform = "translate(" + (x - w / 2).toFixed(1) + "px," + (y - h / 2).toFixed(1) + "px) rotate(" + ang.toFixed(1) + "deg) scale(" + sc.toFixed(3) + ")";
      if (o.seconds > 0 && el >= o.seconds) { stopped = true; if (onEnd) onEnd(); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { stopped = true; if (raf) cancelAnimationFrame(raf); };
  }

  // Gambar memantul keliling layar sampai ⏹ Hentikan (atau sampai `seconds` bila > 0).
  async function imgBounce(src, o) {
    if (!src) { showStatus("⚠️ Belum ada gambar -- upload dulu di panel 🖼️ Gambar.", false); return; }
    const layer = makeLayer();
    let dead = false, stopMotion = null;
    const clean = register(layer, () => { dead = true; if (stopMotion) stopMotion(); });
    stopMotion = await runImgMotion(layer, src, o, () => dead, () => clean());
    await new Promise((r) => { const iv = setInterval(() => { if (dead) { clearInterval(iv); r(); } }, 500); });
  }

  function dimRgba(hex, opPct) {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || "")) || [0, "00", "00", "00"];
    const op = opPct == null || opPct === "" || isNaN(Number(opPct)) ? 50 : Math.min(100, Math.max(0, Number(opPct)));
    return "rgba(" + parseInt(m[1], 16) + "," + parseInt(m[2], 16) + "," + parseInt(m[3], 16) + "," + (op / 100).toFixed(2) + ")";
  }
  // Gambar akhir saat Timer / Jam Target selesai (dipanggil present.html di Layar 2).
  let endClean = null;
  function endImageHide() { if (endClean) { const f = endClean; endClean = null; f(); } }
  function endImage(fx) {
    endImageHide();
    if (!fx || !fx.img) return;
    const layer = makeLayer();
    if (fx.dim) layer.style.background = dimRgba(fx.dimColor, fx.dimOpacity); // book250d: warna + transparansi latar bisa diatur (0% = layar sebelumnya tidak tertutup)
    let tm = 0, dead = false, stopMotion = null;
    const clean = register(layer, () => { dead = true; if (tm) clearTimeout(tm); if (stopMotion) stopMotion(); endClean = null; });
    endClean = clean;
    const topPct = fx.pos === "top" ? 28 : fx.pos === "bottom" ? 72 : 50;
    // book250: memantul / jatuh-mantul / berdenyut (zoom) / putar berlawanan jarum jam -> pakai mesin gerak
    const mv = fx.move === "bounce" || fx.move === "gravity" ? fx.move : "still";
    const rotDir = normRot(fx), zoomOn = !!fx.zoom;
    if (mv !== "still" || zoomOn || rotDir === "ccw") {
      if (Number(fx.seconds) > 0) tm = setTimeout(() => clean(), Number(fx.seconds) * 1000);
      runImgMotion(layer, fx.img, { size: Number(fx.size) || 50, speed: Number(fx.speed) || 5, motion: mv, rot: rotDir, period: Number(fx.period) || 6, zoom: zoomOn, zoomAmt: fx.zoomAmt, zoomPeriod: fx.zoomPeriod, seconds: 0 }, () => dead, null, topPct).then((st) => { stopMotion = st || null; if (dead && st) st(); });
      return;
    }
    const side = Math.max(40, Math.min(vw(), vh()) * ((Number(fx.size) || 50) / 100));
    const img = document.createElement("img");
    img.alt = ""; img.draggable = false; img.src = fx.img;
    img.style.cssText = "position:absolute;left:50%;top:" + topPct + "%;max-width:none;width:" + side + "px;height:" + side + "px;object-fit:contain;margin:" + (-side / 2) + "px 0 0 " + (-side / 2) + "px;filter:drop-shadow(0 6px 14px #0008)";
    layer.appendChild(img);
    animate(img, [{ opacity: 0, scale: "0.6" }, { opacity: 1, scale: "1" }], { duration: 450, easing: "ease-out" });
    if (rotDir === "cw") { try { img.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: Math.max(1, Number(fx.period) || 6) * 1000, iterations: Infinity, easing: "linear" }); } catch (e) { /* abaikan */ } } // searah jarum jam
    if (Number(fx.seconds) > 0) tm = setTimeout(() => clean(), Number(fx.seconds) * 1000);
  }

  function play(id, opts) {
    const o = opts || {};
    if (id === "stop") { stopAll(); return Promise.resolve(); }
    const effect = LIST.filter((e) => e.id === id)[0];
    if (id === "vmute") { setVMute(!!o.mute); return Promise.resolve(); } // book201: mute/unmute suara kendaraan secara langsung (tidak menghentikan efek)
    if (!effect) return Promise.resolve();
    if (id.indexOf("amen") !== 0) stopAll(); // book193: Amin singkat tidak menghentikan efek lain
    playSound(effect, o.src);
    if (id.indexOf("amen") === 0) return amen(id, o.apos);
    if (id === "call-lord") return callLord(o.text);
    if (id.indexOf("word-") === 0) return wordGlow(id, o.text, o.wstyle);
    if (id === "img-bounce") return imgBounce(o.img, Object.assign({}, getImgOpts(), o.iopt || {})); // book249
    if (id.indexOf("veh-") === 0) return vehicle(id, o.text, o.vopt);
    if (id === "sun") return sun();
    if (id === "party-bottom") return party(false, o.text);
    if (id === "party-top") return party(true, o.text);
    if (id === "golden") return golden(o.text);
    if (id === "walker") return walker();
    if (id === "shush") return shush();
    if (id === "icecream") return iceCream(o.text, o.seconds);
    if (id === "aquarium") return aquarium(o.text);
    if (id === "count") return countGame(o.text);
    return Promise.resolve();
  }

  // Tombol untuk Studio: onPick(id, {src, text}) dipanggil saat tombol ditekan.
  // book203 -- tulisan CUSTOM tersimpan: sekali diketik, tombol langsung tayang; ubah lewat tombol ✏️.
  const CUSTOM_WORD_KEY = LS_PREFIX + "custom_word_v1";
  const customWord = {
    get() { try { return (localStorage.getItem(CUSTOM_WORD_KEY) || "").trim(); } catch (e) { return ""; } },
    set(t) { try { localStorage.setItem(CUSTOM_WORD_KEY, String(t || "").trim()); } catch (e) { /* abaikan */ } if (customWord.onChange) customWord.onChange(); },
    ask() { const cur = customWord.get(); const t = prompt("Tulisan timbul apa? (mis. Puji Tuhan, Selamat Natal)", cur); if (t === null) return ""; if (!t.trim()) return ""; customWord.set(t); return t.trim(); },
    // dipakai tombol: ada tersimpan -> langsung; belum ada -> kolom teks Panel Efek, kalau kosong tanya dulu
    resolve(fieldText) { const c = customWord.get(); if (c) return c; if (fieldText && fieldText.trim()) { customWord.set(fieldText); return fieldText.trim(); } return customWord.ask(); },
    onChange: null,
  };
  let lastTextIn = null; // book198: kolom teks Panel Efek (dipakai pintasan tulisan CUSTOM)

  // book249 -- alur tombol 🖼️: ada gambar tersimpan -> langsung tayang; belum -> pilih berkas dulu.
  async function imgPlayFlow(onPick) {
    let src = await imgGet();
    if (!src) src = await pickImageFile();
    if (!src) return;
    onPick("img-bounce", { img: src, iopt: getImgOpts() });
  }
  function mkRow(labelText, control, extra) {
    const r = document.createElement("div"); r.style.cssText = "display:flex;align-items:center;gap:8px;margin:5px 0;flex-wrap:wrap;";
    const l = document.createElement("span"); l.textContent = labelText; l.style.cssText = "min-width:120px;font-size:13px;";
    r.appendChild(l); r.appendChild(control); if (extra) r.appendChild(extra); return r;
  }
  function mkRange(min, max, val, fmt, onChange) {
    const wrap = document.createElement("span"); wrap.style.cssText = "display:inline-flex;align-items:center;gap:6px;";
    const rg = document.createElement("input"); rg.type = "range"; rg.min = min; rg.max = max; rg.value = val; rg.style.width = "140px";
    const out = document.createElement("span"); out.style.cssText = "min-width:48px;font-size:12px;"; out.textContent = fmt(val);
    rg.addEventListener("input", () => { out.textContent = fmt(rg.value); onChange(Number(rg.value)); });
    wrap.appendChild(rg); wrap.appendChild(out); return wrap;
  }
  function mkSelect(opts, val, onChange) {
    const s = document.createElement("select"); s.className = "columns-lang-select";
    opts.forEach((p) => { const o = document.createElement("option"); o.value = p[0]; o.textContent = p[1]; if (p[0] === val) o.selected = true; s.appendChild(o); });
    s.addEventListener("change", () => onChange(s.value)); return s;
  }
  // Kotak pratinjau + tombol upload/hapus (dipakai di Panel Efek dan di kotak Timer).
  function imgPicker() {
    const box = document.createElement("div"); box.style.cssText = "display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0;";
    const th = document.createElement("div"); th.style.cssText = "width:56px;height:56px;border:1px solid #8884;border-radius:8px;background:repeating-conic-gradient(#ccc 0 25%,#fff 0 50%) 0 0/12px 12px;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:11px;color:#555;text-align:center;";
    const up = document.createElement("button"); up.type = "button"; up.className = "chip-btn small";
    const del = document.createElement("button"); del.type = "button"; del.className = "chip-btn small"; del.textContent = "🗑 Hapus gambar";
    const paint = (src) => {
      th.innerHTML = "";
      if (src) { const i = document.createElement("img"); i.src = src; i.style.cssText = "max-width:100%;max-height:100%;"; th.appendChild(i); up.textContent = "📤 Ganti gambar"; del.style.display = ""; }
      else { th.textContent = "belum ada"; up.textContent = "📤 Upload gambar"; del.style.display = "none"; }
    };
    up.addEventListener("click", () => { pickImageFile(); });
    del.addEventListener("click", () => { if (confirm("Hapus gambar yang tersimpan?")) imgSet(""); });
    imgListeners.push(paint); paint(imgCache);
    imgGet().then(paint);
    box.appendChild(th); box.appendChild(up); box.appendChild(del);
    return box;
  }
  const ROT_CHOICES = [["none", "Tegak lurus (tidak berputar)"], ["cw", "Berputar searah jarum jam ↻"], ["ccw", "Berputar berlawanan jarum jam ↺"]];
  // book250: saklar + kekuatan + kecepatan zoom (membesar-mengecil)
  function zoomRows(parent, o, save) {
    const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !!o.zoom;
    const more = document.createElement("div"); more.style.display = o.zoom ? "" : "none";
    cb.addEventListener("change", () => { save({ zoom: cb.checked }); more.style.display = cb.checked ? "" : "none"; });
    parent.appendChild(mkRow("Zoom besar-kecil", cb, (() => { const t = document.createElement("span"); t.style.fontSize = "12px"; t.textContent = "gambar membesar & mengecil saat bergerak"; return t; })()));
    more.appendChild(mkRow("Kekuatan zoom", mkRange(5, 70, o.zoomAmt || 40, (v) => "±" + v + "%", (v) => save({ zoomAmt: v }))));
    more.appendChild(mkRow("Satu denyut", mkRange(1, 10, Math.round((o.zoomPeriod || 2) * 1), (v) => v + " dtk", (v) => save({ zoomPeriod: v }))));
    parent.appendChild(more);
  }
  function imageEditor(onPick) {
    const det = document.createElement("details"); det.className = "ps-pointer-hint"; det.style.cssText = "margin:8px 0;";
    const sm = document.createElement("summary"); sm.textContent = "🖼️ Gambar upload (memantul / akhir timer)"; sm.style.cssText = "cursor:pointer;font-weight:700;"; det.appendChild(sm);
    const note = document.createElement("div"); note.style.cssText = "font-size:12px;margin:4px 0;"; note.textContent = "Upload sekali, tersimpan di perangkat ini. Sesudah itu cukup klik tombol 🖼️ di atas -- langsung memantul lagi tanpa upload ulang. Berhenti: ⏹ HENTIKAN SEMUA atau tombol Berhenti di bawah.";
    det.appendChild(note);
    det.appendChild(imgPicker());
    const o = getImgOpts();
    det.appendChild(mkRow("Gerakan", mkSelect([["bounce", "Memantul keliling layar"], ["gravity", "Jatuh-mantul naik turun (gravitasi)"]], o.motion, (v) => setImgOpts({ motion: v }))));
    det.appendChild(mkRow("Ukuran", mkRange(5, 70, o.size, (v) => v + "%", (v) => setImgOpts({ size: v }))));
    det.appendChild(mkRow("Kecepatan", mkRange(1, 10, o.speed, (v) => String(v), (v) => setImgOpts({ speed: v }))));
    det.appendChild(mkRow("Posisi gambar", mkSelect(ROT_CHOICES, o.rot, (v) => setImgOpts({ rot: v, rotate: v !== "none" }))));
    det.appendChild(mkRow("Satu putaran", mkRange(1, 30, o.period, (v) => v + " dtk", (v) => setImgOpts({ period: v }))));
    zoomRows(det, o, setImgOpts);
    const sec = document.createElement("input"); sec.type = "number"; sec.min = "0"; sec.max = "3600"; sec.value = String(o.seconds); sec.className = "ps-input"; sec.style.width = "80px";
    sec.addEventListener("change", () => setImgOpts({ seconds: Math.max(0, Number(sec.value) || 0) }));
    det.appendChild(mkRow("Berhenti sendiri", sec, (() => { const t = document.createElement("span"); t.style.fontSize = "12px"; t.textContent = "detik (0 = terus sampai ⏹ Hentikan)"; return t; })()));
    const br = document.createElement("div"); br.style.cssText = "display:flex;gap:8px;margin-top:6px;";
    const go = document.createElement("button"); go.type = "button"; go.className = "chip-btn"; go.textContent = "▶️ Mulai memantul"; go.addEventListener("click", () => imgPlayFlow(onPick));
    const st = document.createElement("button"); st.type = "button"; st.className = "chip-btn"; st.textContent = "⏹ Berhenti"; st.addEventListener("click", () => onPick("stop", {}));
    br.appendChild(go); br.appendChild(st); det.appendChild(br);
    return det;
  }
  // Kontrol "gambar saat Timer selesai" -- dipasang Studio di kotak Timer (div #psTimerEndFx). Dikirim bersama perintah Mulai (endFx).
  function renderTimerEndControls(container) {
    if (!container) return;
    container.innerHTML = "";
    imgGet().then(() => { /* hangatkan cache supaya getTimerEndFx() bisa dibaca sinkron */ });
    const e = getImgEnd();
    const head = document.createElement("div"); head.style.cssText = "display:flex;align-items:center;gap:6px;margin-top:2px;";
    const tri = document.createElement("button"); tri.type = "button"; tri.className = "chip-btn small"; tri.style.cssText = "padding:2px 8px;min-width:30px;";
    const lab = document.createElement("label"); lab.className = "more-menu-toggle"; lab.style.cssText = "margin-top:2px;flex:1;";
    const sp = document.createElement("span"); sp.textContent = "🖼️ Gambar saat timer selesai";
    const tg = document.createElement("span"); tg.className = "toggle-switch";
    const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = e.on;
    const sl = document.createElement("span"); sl.className = "toggle-slider";
    tg.appendChild(cb); tg.appendChild(sl); lab.appendChild(sp); lab.appendChild(tg);
    head.appendChild(tri); head.appendChild(lab); container.appendChild(head);
    const body = document.createElement("div"); body.style.cssText = "margin:4px 0 6px;";
    // book250d: segitiga ▸/▾ = lipat/buka pengaturan (tetap bisa dilipat walau saklar menyala, supaya Studio minimalis)
    let collapsed = !!e.collapsed;
    const paintTri = () => { const vis = cb.checked && !collapsed; tri.textContent = vis ? "▾" : "▸"; tri.style.opacity = cb.checked ? "1" : ".45"; tri.title = !cb.checked ? "Nyalakan saklar dulu untuk membuka pengaturan" : (collapsed ? "Buka pengaturan gambar timer" : "Lipat (minimize) pengaturan gambar timer"); body.style.display = vis ? "" : "none"; };
    tri.addEventListener("click", () => { if (!cb.checked) return; collapsed = !collapsed; setImgEnd({ collapsed }); paintTri(); });
    cb.addEventListener("change", () => { if (cb.checked) { collapsed = false; setImgEnd({ on: true, collapsed: false }); } else setImgEnd({ on: false }); paintTri(); });
    const hint = document.createElement("div"); hint.style.cssText = "font-size:12px;margin:2px 0;"; hint.textContent = "Selain angka merah, gambar upload tampil di Layar 2 saat hitungan mencapai 0 (Timer maupun Jam Target). Ditutup dengan 🔁 Ulang / ✖️.";
    body.appendChild(hint);
    body.appendChild(imgPicker());
    body.appendChild(mkRow("Gerakan", mkSelect([["still", "Diam di tempat (tegak seperti biasa)"], ["bounce", "Memantul keliling layar"], ["gravity", "Jatuh-mantul naik turun"]], e.move, (v) => setImgEnd({ move: v }))));
    body.appendChild(mkRow("Kecepatan gerak", mkRange(1, 10, e.speed, (v) => String(v), (v) => setImgEnd({ speed: v }))));
    body.appendChild(mkRow("Posisi gambar", mkSelect(ROT_CHOICES, e.rot, (v) => setImgEnd({ rot: v, rotate: v !== "none" }))));
    body.appendChild(mkRow("Satu putaran", mkRange(1, 30, e.period, (v) => v + " dtk", (v) => setImgEnd({ period: v }))));
    zoomRows(body, e, setImgEnd);
    body.appendChild(mkRow("Ukuran", mkRange(10, 90, e.size, (v) => v + "%", (v) => setImgEnd({ size: v }))));
    body.appendChild(mkRow("Letak", mkSelect([["center", "Tengah layar"], ["top", "Atas"], ["bottom", "Bawah"]], e.pos, (v) => setImgEnd({ pos: v }))));
    const dim = document.createElement("input"); dim.type = "checkbox"; dim.checked = e.dim;
    const dimBox = document.createElement("div"); dimBox.style.display = e.dim ? "" : "none";
    dim.addEventListener("change", () => { setImgEnd({ dim: dim.checked }); dimBox.style.display = dim.checked ? "" : "none"; });
    body.appendChild(mkRow("Latar berwarna", dim, (() => { const t = document.createElement("span"); t.style.fontSize = "12px"; t.textContent = "mati = layar sebelumnya tidak ditutup sama sekali"; return t; })()));
    // book250d: warna latar (abu-abu gelap, pastel, emas 24K, atau pilih sendiri) + transparansi
    const cur = { c: e.dimColor }; const chips = []; const cpick = document.createElement("input"); cpick.type = "color"; cpick.value = e.dimColor; cpick.title = "Pilih warna sendiri";
    const DIM_COLORS = [["#000000", "Abu-abu gelap"], ["#f8c8dc", "Pastel pink"], ["#bcd9f5", "Pastel biru"], ["#c5e8c9", "Pastel hijau"], ["#fff2b3", "Pastel kuning"], ["#d9ccf2", "Pastel ungu"], ["#e9c977", "Emas 24K"], ["#ffffff", "Putih"]];
    const paintChips = () => chips.forEach((ch) => { ch.style.outline = ch.dataset.c.toLowerCase() === cur.c.toLowerCase() ? "3px solid #2c5fd0" : "1px solid #8886"; });
    const chipRow = document.createElement("span"); chipRow.style.cssText = "display:inline-flex;gap:5px;flex-wrap:wrap;align-items:center;";
    DIM_COLORS.forEach((d) => { const b = document.createElement("button"); b.type = "button"; b.dataset.c = d[0]; b.title = d[1]; b.style.cssText = "width:26px;height:26px;border-radius:50%;border:0;cursor:pointer;background:" + d[0] + ";"; b.addEventListener("click", () => { cur.c = d[0]; cpick.value = d[0]; setImgEnd({ dimColor: d[0] }); paintChips(); }); chips.push(b); chipRow.appendChild(b); });
    cpick.addEventListener("input", () => { cur.c = cpick.value; setImgEnd({ dimColor: cpick.value }); paintChips(); });
    chipRow.appendChild(cpick); paintChips();
    dimBox.appendChild(mkRow("Warna latar", chipRow));
    dimBox.appendChild(mkRow("Tebal latar", mkRange(0, 90, e.dimOpacity, (v) => v + "%", (v) => setImgEnd({ dimOpacity: v }))));
    body.appendChild(dimBox);
    const sec = document.createElement("input"); sec.type = "number"; sec.min = "0"; sec.max = "3600"; sec.value = String(e.seconds); sec.className = "ps-input"; sec.style.width = "80px";
    sec.addEventListener("change", () => setImgEnd({ seconds: Math.max(0, Number(sec.value) || 0) }));
    body.appendChild(mkRow("Tampil selama", sec, (() => { const t = document.createElement("span"); t.style.fontSize = "12px"; t.textContent = "detik (0 = sampai ditutup)"; return t; })()));
    const test = document.createElement("button"); test.type = "button"; test.className = "chip-btn small"; test.textContent = "👁️ Coba di layar ini";
    test.addEventListener("click", async () => { const src = await imgGet(); if (!src) { showStatus("⚠️ Upload gambar dulu.", false); return; } const c = getImgEnd(); endImage({ img: src, size: c.size, rotate: c.rotate, rot: c.rot, period: c.period, pos: c.pos, dim: c.dim, dimColor: c.dimColor, dimOpacity: c.dimOpacity, seconds: c.seconds || 6, move: c.move, speed: c.speed, zoom: c.zoom, zoomAmt: c.zoomAmt, zoomPeriod: c.zoomPeriod }); });
    body.appendChild(test);
    container.appendChild(body); paintTri();
  }
  function renderStudioControls(container, onPick) {
    if (!container) return;
    container.innerHTML = "";
    const row = document.createElement("div");
    row.className = "ps-btn-row";
    const textIn = document.createElement("input");
    lastTextIn = textIn;
    textIn.type = "text"; textIn.className = "ps-input"; textIn.placeholder = "Teks di layar (opsional), mis. Selamat Ulang Tahun!";
    textIn.style.cssText = "width:100%; margin:6px 0;";
    let customBtn = null;
    const secIn = document.createElement("input");
    secIn.type = "number"; secIn.min = "3"; secIn.max = "120"; secIn.value = "12"; secIn.className = "ps-input";
    secIn.title = "Es Krim Tenang: berapa DETIK jeda tiap scoop es krim (6 scoop total)";
    secIn.style.cssText = "width:70px; margin:6px 6px 6px 0;";
    LIST.forEach((e) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip-btn small";
      b.textContent = e.icon + " " + e.label;
      if (e.id === "word-custom") customBtn = b;
      b.addEventListener("click", () => {
        if (e.id === "img-bounce") { imgPlayFlow(onPick); return; } // book249: sudah pernah upload -> langsung memantul; belum -> pilih gambar dulu
        if (e.id === "word-custom") { const t = customWord.resolve(textIn.value); if (!t) return; onPick(e.id, { src: "", text: t, seconds: 12 }); return; }
        const withText = e.id === "golden" || e.id.indexOf("party") === 0 || e.id === "icecream" || e.id === "aquarium" || e.id === "count" || e.id === "call-lord" || e.id.indexOf("word-") === 0 || e.id.indexOf("veh-") === 0;
        onPick(e.id, { src: e.song ? getSongUrl(e.song) : "", text: withText ? textIn.value.trim() : "", seconds: Number(secIn.value) || 12 });
      });
      row.appendChild(b);
      if (e.id === "word-custom") {
        const pen = document.createElement("button"); pen.type = "button"; pen.className = "chip-btn small"; pen.textContent = "✏️"; pen.title = "Ganti isi tulisan CUSTOM (tombol di sebelah kiri langsung menayangkan tulisan tersimpan)";
        pen.addEventListener("click", () => { customWord.ask(); });
        row.appendChild(pen);
      }
    });
    const paintCustom = () => { if (!customBtn) return; const c = customWord.get(); customBtn.textContent = "✨ Tulisan CUSTOM: " + (c ? "“" + c + "”" : "(belum diisi, klik ✏️)"); };
    customWord.onChange = paintCustom; paintCustom();
    const stop = document.createElement("button");
    stop.type = "button"; stop.className = "chip-btn"; stop.textContent = "⏹ HENTIKAN SEMUA (efek, suara, lagu, bel)";
    stop.title = "Hentikan seketika semua efek layar + suara + lagu efek + bel di Layar 2";
    stop.style.cssText = "width:100%; margin:0 0 8px; padding:8px 10px; font-weight:800; background:#c0392b; color:#fff; border:1px solid #922b21; border-radius:10px;";
    stop.addEventListener("click", () => onPick("stop", {}));
    container.appendChild(stop);
    container.appendChild(row);
    container.appendChild(textIn);
    const secLbl = document.createElement("div"); secLbl.className = "ps-pointer-hint"; secLbl.appendChild(secIn); secLbl.appendChild(document.createTextNode("detik per scoop (🍦 Es Krim Tenang, 6 scoop). Teks di atas dipakai sebagai judul efek 🍦/🐠 juga."));
    container.appendChild(secLbl);
    container.appendChild(vehicleEditor(onPick));
    container.appendChild(amenPosEditor(onPick));
    container.appendChild(wordStyleEditor());
    container.appendChild(imageEditor(onPick)); // book249
    imgGet();
    container.appendChild(songEditor());
  }
  // book201 -- pengaturan kendaraan: suara per kendaraan (bawaan NYALA), mute cepat, jumlah lintasan, kecepatan, terus sampai Hentikan.
  function vehicleEditor(onPick) {
    const box = document.createElement("div"); box.style.cssText = "margin:10px 0; padding:8px; border:1px solid #e0cf9f; border-radius:10px; background:#fffaf0;";
    const st = getVehicleOpts();
    const save = () => setVehicleOpts(st);
    const h = document.createElement("div"); h.style.cssText = "font-weight:800; margin-bottom:6px;"; h.textContent = "🚂 Kendaraan (Berjalan / Terbang bersama Yesus)"; box.appendChild(h);
    const r1 = document.createElement("div"); r1.style.cssText = "display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-bottom:6px; font-size:.85em;";
    const lab1 = document.createElement("span"); lab1.textContent = "🔊 Suara:"; r1.appendChild(lab1);
    VEH_KINDS.forEach((k) => {
      const l = document.createElement("label"); l.style.cssText = "display:flex; gap:3px; align-items:center;";
      const c = document.createElement("input"); c.type = "checkbox"; c.checked = st.sound[k] !== false;
      c.addEventListener("change", () => { st.sound[k] = c.checked; save(); });
      l.appendChild(c); l.appendChild(document.createTextNode(VEH_LABEL[k])); r1.appendChild(l);
    });
    box.appendChild(r1);
    const r2 = document.createElement("div"); r2.style.cssText = "display:flex; gap:10px; flex-wrap:wrap; align-items:center; font-size:.85em;";
    const mute = document.createElement("button"); mute.type = "button"; mute.className = "chip-btn small";
    const paint = () => { const m = getVehicleOpts().muted; mute.textContent = m ? "🔇 Suara kendaraan: MATI (klik = nyalakan)" : "🔊 Suara kendaraan: NYALA (klik = mute)"; };
    mute.addEventListener("click", () => { const nx = !getVehicleOpts().muted; setVMute(nx); onPick("vmute", { mute: nx }); paint(); });
    paint(); r2.appendChild(mute);
    const sp = document.createElement("select"); sp.className = "columns-lang-select";
    [["slow", "Pelan"], ["mid", "Sedang"], ["fast", "Cepat"]].forEach(([v, l]) => { const o = document.createElement("option"); o.value = v; o.textContent = "Kecepatan: " + l; sp.appendChild(o); });
    sp.value = st.speed; sp.addEventListener("change", () => { st.speed = sp.value; save(); }); r2.appendChild(sp);
    const tl = document.createElement("label"); tl.textContent = "Lintasan: ";
    const tn = document.createElement("input"); tn.type = "number"; tn.min = "1"; tn.max = "8"; tn.value = String(st.trips); tn.className = "ps-input"; tn.style.cssText = "width:54px;";
    tn.title = "Jumlah lintasan: 2 = pergi lalu pulang (bolak-balik)";
    tn.addEventListener("change", () => { const raw = Number(tn.value); st.trips = Math.max(1, Math.min(8, Math.round(raw) || (raw === 0 ? 1 : 2))); tn.value = String(st.trips); save(); tnInfo.textContent = (raw > 8) ? "Maksimal 8, otomatis jadi 8." : (raw < 1 ? "Minimal 1, otomatis jadi 1." : ""); });
    tl.appendChild(tn); r2.appendChild(tl);
    const tnInfo = document.createElement("span"); tnInfo.style.cssText = "color:#b34700; font-size:.9em;"; r2.appendChild(tnInfo);
    const tnHelp = document.createElement("div"); tnHelp.style.cssText = "flex-basis:100%; font-size:.85em; color:#6a5a3a;";
    tnHelp.textContent = "Lintasan = berapa kali kendaraan melintasi layar (1 lintasan = sekali lewat dari satu sisi ke sisi seberang). 1 = sekali lewat saja; 2 = pergi lalu pulang (bawaan); 3 = pergi-pulang-pergi; dst. Boleh diisi 1 sampai 8 (0 jadi 1, lebih dari 8 jadi 8). Mau terus tanpa batas? Centang \"terus bolak-balik sampai Hentikan\".";
    r2.appendChild(tnHelp);
    const ll = document.createElement("label"); ll.style.cssText = "display:flex; gap:3px; align-items:center;";
    const lc = document.createElement("input"); lc.type = "checkbox"; lc.checked = !!st.loop; lc.addEventListener("change", () => { st.loop = lc.checked; save(); });
    ll.appendChild(lc); ll.appendChild(document.createTextNode("terus bolak-balik sampai Hentikan")); r2.appendChild(ll);
    box.appendChild(r2);
    return box;
  }
  // book196 -- posisi gambar Amin + "Cek versi Layar 2".
  let statusEl = null;
  function showStatus(t, good) { if (statusEl) { statusEl.textContent = t; statusEl.style.color = good ? "#1b6b28" : "#b34700"; } }
  function amenPosEditor(onPick) {
    const box = document.createElement("div"); box.style.cssText = "margin:10px 0; padding:8px; border:1px solid #e0cf9f; border-radius:10px; background:#fffaf0;";
    const h = document.createElement("div"); h.style.cssText = "font-weight:800; margin-bottom:6px;"; h.textContent = "🙏 Posisi gambar Amin"; box.appendChild(h);
    const row = document.createElement("div"); row.style.cssText = "display:flex; gap:8px; flex-wrap:wrap; align-items:center;";
    const sel = document.createElement("select"); sel.className = "columns-lang-select";
    [["random", "🎲 Acak tiap kali"], ["locked", "📍 Kunci: acak sekali lalu tetap di situ"], ["left", "⬅️ Kiri"], ["center", "⏺️ Tengah"], ["right", "➡️ Kanan"]].forEach(([v, l]) => { const o = document.createElement("option"); o.value = v; o.textContent = l; sel.appendChild(o); });
    sel.value = getAmenPos().mode;
    sel.addEventListener("change", () => { const c = getAmenPos(); c.mode = sel.value; if (sel.value !== "locked") c.x = null; setAmenPos(c); });
    const re = document.createElement("button"); re.type = "button"; re.className = "chip-btn small"; re.textContent = "🎲 Acak posisi baru";
    re.title = "Pilih posisi acak yang baru (dipakai bila mode Kunci)"; re.addEventListener("click", () => { const c = getAmenPos(); c.x = rnd(0.12, 0.7); setAmenPos(c); });
    row.appendChild(sel); row.appendChild(re); box.appendChild(row);
    const chk = document.createElement("div"); chk.style.cssText = "margin-top:8px;";
    const b = document.createElement("button"); b.type = "button"; b.className = "chip-btn small"; b.textContent = "🩺 Cek versi Layar 2";
    b.title = "Memastikan Layar 2 memuat berkas terbaru (Stop & potong suara)"; b.addEventListener("click", () => { showStatus("Menunggu jawaban Layar 2…", true); onPick("ping", {}); });
    statusEl = document.createElement("div"); statusEl.style.cssText = "font-size:.85em; margin-top:4px;";
    chk.appendChild(b); chk.appendChild(statusEl); box.appendChild(chk); box.__chk = chk;
    return box;
  }
  // book195 -- pengaturan "Tulisan Timbul": warna tiap kata, font, jumlah kedip, tahan sampai Hentikan.
  function wordStyleEditor() {
    const box = document.createElement("div"); box.className = "ff-wordstyle"; box.style.cssText = "margin:10px 0; padding:8px; border:1px solid #e0cf9f; border-radius:10px; background:#fffaf0;";
    const st = getWordStyle();
    const save = () => setWordStyle(st);
    const h = document.createElement("div"); h.style.cssText = "font-weight:800; margin-bottom:6px;"; h.textContent = "🎨 Gaya Tulisan Timbul (AMIN / HALELUYA / O TUHAN YESUS / PUJI TUHAN / CUSTOM)"; box.appendChild(h);
    const r1 = document.createElement("div"); r1.style.cssText = "display:flex; gap:12px; flex-wrap:wrap; align-items:center; margin-bottom:6px;";
    [["word-amen", "AMIN"], ["word-haleluya", "HALELUYA"], ["word-lord", "O TUHAN YESUS"], ["word-puji", "PUJI TUHAN"], ["word-custom", "CUSTOM"]].forEach(([id, lab]) => {
      const w = document.createElement("label"); w.style.cssText = "display:flex; gap:4px; align-items:center; font-size:.85em;";
      const c = document.createElement("input"); c.type = "color"; c.value = st.colors[id]; c.style.cssText = "width:34px; height:26px; padding:0; border:1px solid #c9a95a;";
      c.addEventListener("input", () => { st.colors[id] = c.value; save(); });
      w.appendChild(c); w.appendChild(document.createTextNode(" " + lab)); r1.appendChild(w);
    });
    const rs = document.createElement("button"); rs.type = "button"; rs.className = "chip-btn small"; rs.textContent = "↺ warna bawaan";
    rs.addEventListener("click", () => { st.colors = Object.assign({}, WORD_DEFAULT_COLOR); save(); box.replaceWith(wordStyleEditor()); });
    r1.appendChild(rs); box.appendChild(r1);
    const r2 = document.createElement("div"); r2.style.cssText = "display:flex; gap:10px; flex-wrap:wrap; align-items:center;";
    const fl = document.createElement("label"); fl.style.cssText = "font-size:.85em;"; fl.textContent = "Font: ";
    const fs = document.createElement("select"); fs.className = "columns-lang-select"; fs.style.cssText = "max-width:230px;";
    const o0 = document.createElement("option"); o0.value = ""; o0.textContent = "Tebal bawaan (Arial Black / Impact)"; o0.style.fontFamily = "Arial Black, Impact, sans-serif"; fs.appendChild(o0);
    const src = document.getElementById("psFontSelect");
    if (src) Array.from(src.options).forEach((o) => { const op = document.createElement("option"); op.value = o.value; op.textContent = o.textContent; op.style.fontFamily = o.value; fs.appendChild(op); });
    fs.value = st.font || ""; fs.style.fontFamily = st.font || "";
    fs.addEventListener("change", () => { st.font = fs.value; fs.style.fontFamily = fs.value || ""; save(); });
    fl.appendChild(fs); r2.appendChild(fl);
    const bl = document.createElement("label"); bl.style.cssText = "font-size:.85em;"; bl.textContent = "Kedip: ";
    const bn = document.createElement("input"); bn.type = "number"; bn.min = "1"; bn.max = "9"; bn.value = String(st.blinks); bn.className = "ps-input"; bn.style.cssText = "width:56px;";
    bn.addEventListener("change", () => { st.blinks = Math.max(1, Math.min(9, Number(bn.value) || 3)); bn.value = String(st.blinks); save(); });
    bl.appendChild(bn); bl.appendChild(document.createTextNode(" kali")); r2.appendChild(bl);
    const hl = document.createElement("label"); hl.style.cssText = "font-size:.85em; display:flex; gap:4px; align-items:center;";
    const hc = document.createElement("input"); hc.type = "checkbox"; hc.checked = !!st.hold;
    hc.addEventListener("change", () => { st.hold = hc.checked; save(); });
    hl.appendChild(hc); hl.appendChild(document.createTextNode(" tahan sampai Hentikan")); r2.appendChild(hl);
    // book198 -- ukuran tulisan timbul (30-100% dari ukuran terbesar yang muat di layar)
    const sl = document.createElement("label"); sl.style.cssText = "font-size:.85em; display:flex; gap:4px; align-items:center;"; sl.appendChild(document.createTextNode("Ukuran: "));
    const sr = document.createElement("input"); sr.type = "range"; sr.min = "30"; sr.max = "100"; sr.value = String(st.size); sr.style.width = "110px";
    const sv = document.createElement("span"); sv.textContent = st.size + "%";
    sr.addEventListener("input", () => { st.size = Number(sr.value); sv.textContent = st.size + "%"; save(); });
    sl.appendChild(sr); sl.appendChild(sv); r2.appendChild(sl);
    box.appendChild(r2);
    return box;
  }

  function songEditor() {
    const box = document.createElement("div");
    box.className = "ff-songs";
    Object.keys(SONG_LABEL).forEach((k) => {
      const line = document.createElement("div");
      line.style.cssText = "display:flex; gap:6px; align-items:center; margin:4px 0; flex-wrap:wrap;";
      const lab = document.createElement("label");
      lab.textContent = "🎵 " + SONG_LABEL[k] + ":";
      lab.style.cssText = "font-size:.85em; min-width:150px;";
      const inp = document.createElement("input");
      inp.type = "text"; inp.className = "ps-input"; inp.style.cssText = "flex:1; min-width:140px;";
      inp.placeholder = "Link MP3 / Google Drive (kosong = suara bawaan)";
      const cur = getSongUrl(k);
      inp.value = cur.indexOf("data:") === 0 ? "(berkas tersimpan di perangkat ini -- kosongkan untuk menghapus)" : cur;
      inp.addEventListener("change", () => { const v = inp.value.trim(); if (v.indexOf("(berkas") === 0) return; setSongUrl(k, v); });
      // book193 -- 📁 pilih berkas suara langsung dari komputer (disimpan di perangkat ini, <= ~1,5 MB; untuk yang lebih besar pakai link MP3/Drive).
      const pickBtn = document.createElement("button");
      pickBtn.type = "button"; pickBtn.className = "chip-btn small"; pickBtn.textContent = "📁 Pilih berkas"; pickBtn.title = "Pilih berkas suara (MP3/WAV/M4A) dari komputer";
      const fileIn = document.createElement("input"); fileIn.type = "file"; fileIn.accept = "audio/*"; fileIn.style.display = "none";
      pickBtn.addEventListener("click", () => fileIn.click());
      fileIn.addEventListener("change", () => {
        const f = fileIn.files && fileIn.files[0]; if (!f) return;
        if (f.size > 1.5 * 1024 * 1024) { alert("Berkas terlalu besar (" + (f.size / 1048576).toFixed(1) + " MB). Batas ±1,5 MB supaya muat di penyimpanan browser.\nPakai berkas yang lebih pendek/kecil, atau isi kolom dengan link MP3 / Google Drive."); fileIn.value = ""; return; }
        const rd = new FileReader();
        rd.onload = () => { try { localStorage.setItem(LS_PREFIX + k, String(rd.result)); inp.value = "(berkas tersimpan di perangkat ini -- kosongkan untuk menghapus)"; } catch (e) { alert("Penyimpanan browser penuh -- berkas tidak tersimpan. Coba berkas yang lebih kecil atau pakai link."); } };
        rd.readAsDataURL(f); fileIn.value = "";
      });
      // book195 -- info DURASI suara yang sudah dimasukkan + batas potong otomatis.
      const dur = document.createElement("span"); dur.style.cssText = "font-size:.8em; min-width:70px; color:#6b5a3a;";
      const mx = document.createElement("input"); mx.type = "text"; mx.className = "ps-input"; mx.style.cssText = "width:64px;";
      mx.value = String(getSongMax(k)); mx.title = "Potong otomatis setelah ... DETIK. Boleh ditulis 90 atau 1:30 (menit:detik). 0 = putar penuh.";
      const mxHint = document.createElement("span"); mxHint.style.cssText = "font-size:.8em; color:#6b5a3a;";
      const showMx = () => { const n = getSongMax(k); mx.value = String(n); mxHint.textContent = n > 0 ? "detik (= " + fmt(n) + ")" : "detik (0 = putar penuh)"; };
      mx.addEventListener("change", () => { setSongMax(k, mx.value); showMx(); refreshDur(); });
      const mxLab = document.createElement("span"); mxLab.style.cssText = "font-size:.8em;"; mxLab.textContent = "✂️ potong di:";
      function fmt(sec) { sec = Math.round(sec); return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); }
      let durToken = 0;
      function refreshDur() {
        const url = getSongUrl(k); const my = ++durToken;
        if (!url) { dur.textContent = "⏱ — (suara bawaan)"; dur.style.color = "#6b5a3a"; return; }
        dur.textContent = "⏱ …";
        let a; try { a = new Audio(); a.preload = "metadata"; } catch (e) { dur.textContent = "⏱ ?"; return; }
        const done = (txt, warn) => { if (my !== durToken) return; dur.textContent = txt; dur.style.color = warn ? "#b34700" : "#6b5a3a"; };
        const t = setTimeout(() => done("⏱ ? (tidak terbaca)"), 9000);
        a.addEventListener("loadedmetadata", () => {
          clearTimeout(t);
          const d = a.duration; if (!isFinite(d)) { done("⏱ ?"); return; }
          const m = getSongMax(k);
          done("⏱ " + fmt(d) + (m > 0 && d > m ? " → dipotong " + m + " dtk" : ""), d > 30 && !(m > 0));
        });
        a.addEventListener("error", () => { clearTimeout(t); done("⏱ ? (tidak terbaca)"); });
        a.src = normalizeUrl(url);
      }
      inp.addEventListener("change", refreshDur);
      fileIn.addEventListener("change", () => setTimeout(refreshDur, 600));
      line.appendChild(lab); line.appendChild(inp); line.appendChild(pickBtn); line.appendChild(fileIn); line.appendChild(dur); line.appendChild(mxLab); line.appendChild(mx); line.appendChild(mxHint);
      box.appendChild(line);
      showMx();
      refreshDur();
    });
    return box;
  }

  // ------------------------------------------------------------
  //  Peluncur di Pustaka Media: 🧸 (boneka jalan) + ⋯ (menu semua efek)
  // ------------------------------------------------------------
  function mountMediaLibraryLauncher() {
    const target = document.getElementById("mediaLibraryOverlay");
    if (!target || document.getElementById("ffLauncher")) return;
    ensureStyle();
    const box = document.createElement("div");
    box.id = "ffLauncher";
    box.className = "ff-launcher";
    box.hidden = true;
    box.innerHTML = `
      <div class="ff-menu" hidden></div>
      <button type="button" class="ff-l-btn ff-l-more" aria-label="Menu efek layar" title="Menu efek layar">⋯</button>
      <button type="button" class="ff-l-btn ff-l-doll" aria-label="Boneka jalan-jalan" title="Boneka jalan-jalan (bengong/berpikir)">🧸</button>`;
    document.body.appendChild(box);
    const menu = box.querySelector(".ff-menu");
    LIST.forEach((e) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip-btn small ff-menu-item";
      b.textContent = e.icon + " " + e.label;
      b.addEventListener("click", () => { menu.hidden = true; play(e.id); });
      menu.appendChild(b);
    });
    const stop = document.createElement("button");
    stop.type = "button"; stop.className = "chip-btn small ff-menu-item"; stop.textContent = "⏹ Hentikan efek";
    stop.addEventListener("click", () => { menu.hidden = true; stopAll(); });
    menu.appendChild(stop);
    menu.appendChild(songEditor());
    box.querySelector(".ff-l-more").addEventListener("click", () => { menu.hidden = !menu.hidden; });
    box.querySelector(".ff-l-doll").addEventListener("click", () => { menu.hidden = true; play("walker"); });
    const sync = () => {
      const open = !target.hidden;
      box.hidden = !open;
      if (!open) { menu.hidden = true; stopAll(); }
    };
    sync();
    try { new MutationObserver(sync).observe(target, { attributes: true, attributeFilter: ["hidden"] }); } catch (e) { setInterval(sync, 700); }
    // layar penuh: pindahkan peluncur ke elemen layar penuh supaya tetap kelihatan
    const reparent = () => { const h = host(); if (box.parentNode !== h) h.appendChild(box); };
    document.addEventListener("fullscreenchange", reparent);
    document.addEventListener("webkitfullscreenchange", reparent);
  }

  function configure(c) { cfg = Object.assign(cfg, c || {}); }

  const CSS = `
.ff-layer{position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden}
.ff-p{position:absolute;left:0;top:0;will-change:transform;line-height:1}
.ff-banner{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);font:800 clamp(28px,7vw,84px)/1.1 system-ui,sans-serif;color:#fff;text-align:center;max-width:92vw;text-shadow:0 3px 0 #e0457b,0 0 24px #ffd23f,0 6px 20px #0008;opacity:0}
.ff-gold-glow{position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,#fff3a8 0%,#ffd23fcc 30%,#b8860b66 65%,#0000 100%);opacity:0}
.ff-gold-rays{position:absolute;left:50%;top:45%;width:230vmax;height:230vmax;transform:translate(-50%,-50%);opacity:0;background:repeating-conic-gradient(from 0deg,#ffe58a55 0deg 8deg,#0000 8deg 20deg);-webkit-mask-image:radial-gradient(circle,#000 0,#0000 55%);mask-image:radial-gradient(circle,#000 0,#0000 55%)}
.ff-gold-stage{position:absolute;left:50%;top:45%;margin-top:-26vmin;width:min(60vmin,420px);opacity:0;transform:translate(-50%,0);text-align:center}
.ff-buzzer-svg{width:100%;filter:drop-shadow(0 0 24px #ffd23f)}
/* book191: teks Golden Buzzer -- dulu lebar kotaknya cuma selebar piala (<=420px) + nowrap, jadi teks panjang meluber ke kanan (tidak di tengah)
   & gradien emas cuma menutup kotak itu (sisanya transparan/tampak putih). Sekarang kotak selebar layar, teks membungkus, dan gradien emas
   dipasang per BARIS (box-decoration-break: clone) supaya SEMUA huruf emas. */
.ff-gold-text{width:92vw;margin:10px 0 0 calc(50% - 46vw);text-align:center;font:900 clamp(26px,6.5vw,72px)/1.12 system-ui,sans-serif;letter-spacing:.04em;white-space:normal;overflow-wrap:anywhere;filter:drop-shadow(0 4px 10px #0009)}
.ff-gold-text span{display:inline;-webkit-box-decoration-break:clone;box-decoration-break:clone;background:linear-gradient(180deg,#fff6b0,#ffd23f 50%,#e8b020);-webkit-background-clip:text;background-clip:text;color:#ffd23f;-webkit-text-fill-color:transparent;-webkit-text-stroke:2px #6b4c06;paint-order:stroke fill}
/* book191/192: efek penenang anak -- TRANSPARAN & KECIL (tulisan di belakang tetap terbaca) */
.ff-pill{position:absolute;width:max-content;max-width:34vw;padding:.3em .8em;border-radius:999px;background:#ffffffd9;color:#7a3556;font:800 clamp(13px,1.8vw,22px)/1.2 system-ui,sans-serif;box-shadow:0 2px 10px #0003;text-align:center}
.ff-ic2{position:absolute;right:3vw;bottom:2vh;pointer-events:none}
.ff-ic2 svg{position:absolute;overflow:visible;filter:drop-shadow(0 2px 3px #0003)}
.ff-aq-fish{position:absolute;left:0;top:0;font-size:clamp(34px,6.5vmin,72px);will-change:transform;opacity:.92;filter:drop-shadow(0 2px 4px #0003)}
.ff-aq-bub{position:absolute;left:0;top:0;border-radius:50%;border:2px solid #ffffffcc;background:#ffffff33}
.ff-cnt-item{position:absolute;line-height:1;opacity:.92;will-change:transform;filter:drop-shadow(0 2px 4px #0003)}
.ff-cnt-item img{display:block;object-fit:contain}
.ff-cnt-res{position:absolute;left:50%;bottom:2.5vh;transform:translateX(-50%);display:flex;flex-wrap:wrap;gap:10px;justify-content:center;width:max-content;max-width:94vw}
.ff-cnt-chip{display:flex;align-items:center;gap:.3em;padding:.15em .6em;border-radius:999px;background:#ffffffe6;color:#3b2a14;font:900 clamp(18px,2.8vw,34px)/1.1 system-ui,sans-serif;box-shadow:0 2px 10px #0004}
.ff-cnt-chip img{height:1.1em;width:auto}
/* book201: kendaraan */
.ff-vw,.ff-rotor,.ff-prop{transform-box:fill-box;transform-origin:50% 50%}
.ff-leg{transform-box:fill-box;transform-origin:50% 0%}
.ff-v-label{padding:.25em .8em;border-radius:999px;background:#fffffff0;color:#6a3d1f;font:900 clamp(15px,2.6vw,30px)/1.15 system-ui,sans-serif;white-space:nowrap;box-shadow:0 2px 10px #0004}
.ff-v-label.rope::after{content:"";position:absolute;top:50%;width:12px;height:2px;background:#6b4a2a}
/* book193: Amin, Seru Nama Tuhan, Matahari */
.ff-amen-fig{position:absolute;bottom:3vh;display:flex;flex-direction:column;align-items:center;will-change:transform}
.ff-amen-row{display:flex;align-items:flex-end;gap:.08em;font-size:clamp(70px,13vmin,130px);line-height:1}
.ff-amen-p{display:flex;flex-direction:column;align-items:center;transform-origin:50% 100%}
.ff-amen-hands{margin-top:-.5em;font-size:.45em;line-height:1}
.ff-amen-bub{position:relative;padding:.12em .7em;margin-bottom:.35em;border-radius:999px;background:#fffffff2;color:#6a3d1f;font:900 clamp(20px,3.2vw,40px)/1.1 system-ui,sans-serif;box-shadow:0 2px 10px #0004}
.ff-amen-bub::after{content:"";position:absolute;left:50%;bottom:-7px;width:14px;height:14px;background:#fffffff2;transform:translateX(-50%) rotate(45deg)}
.ff-cl-glow{position:absolute;left:0;right:0;bottom:0;height:38vh;background:radial-gradient(ellipse at 50% 100%,#ffe9a8aa,#ffd86b44 45%,transparent 72%);opacity:0}
.ff-cl-p{position:absolute;bottom:2vh;display:flex;flex-direction:column;align-items:center;font-size:clamp(50px,9.5vmin,96px);line-height:1}
.ff-cl-hands{font-size:.5em;margin-bottom:-.12em}
.ff-sun-glow{position:absolute;top:-26vh;left:-20vw;width:70vw;height:80vh;background:radial-gradient(ellipse at 50% 30%,#fff7d0cc,#ffe08a66 38%,transparent 72%);mix-blend-mode:screen;opacity:0}
.ff-sun-rays{position:absolute;left:0;right:0;top:0;height:75vh;background:repeating-conic-gradient(from -30deg at 30% -12%,#fff3b04d 0 5deg,transparent 5deg 13deg);-webkit-mask-image:linear-gradient(#000,transparent 78%);mask-image:linear-gradient(#000,transparent 78%);mix-blend-mode:screen;opacity:0}
.ff-sun-glint{position:absolute;width:var(--s,16px);height:var(--s,16px);opacity:0;background:radial-gradient(circle,#fff 0 18%,#fff7c8aa 30%,transparent 62%);clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)}
body.fx-sun #text,body.fx-sun #ref,body.fx-sun #refSub{transition:color 1s,text-shadow 1s}
body.fx-sun-out #text,body.fx-sun-out #ref,body.fx-sun-out #refSub{transition:color 1.1s,text-shadow 1.1s}
/* teks tampak 3D (timbul keemasan) selama Matahari menyala -- isi tulisan TIDAK berubah, hanya warna & bayangan */
body.fx-sun #text,body.fx-sun #text .verse-version-block{color:#fff0b8 !important}
body.fx-sun #text,body.fx-sun #ref,body.fx-sun #refSub,body.fx-sun #text .verse-version-block{animation:ffSun3d 3.2s ease-in-out infinite alternate;text-shadow:.02em .02em 0 #d9a21b,.04em .04em 0 #c58f12,.06em .06em 0 #b07c0c,.08em .09em .08em #000a,0 0 .35em #ffd86b99}
@keyframes ffSun3d{from{text-shadow:.02em .02em 0 #d9a21b,.04em .04em 0 #c58f12,.06em .06em 0 #b07c0c,.08em .09em .08em #000a,-.05em -.04em .3em #ffe9a8aa}to{text-shadow:.02em .02em 0 #e6b02a,.04em .04em 0 #d19a1a,.06em .06em 0 #bb8814,.08em .09em .08em #000a,.08em -.04em .5em #fff3c8}}
.ff-walker{position:absolute;left:0;bottom:6px;width:clamp(90px,16vmin,150px);transform:translateX(-200px)}
.ff-doll-svg{width:100%;display:block;overflow:visible}
.ff-bubble{position:absolute;left:50%;bottom:100%;transform:translateX(-30%);margin-bottom:4px;background:#fff;color:#222;border:2px solid #333;border-radius:16px;padding:5px 12px;font:600 clamp(14px,2.4vmin,22px)/1.2 system-ui,sans-serif;white-space:nowrap;box-shadow:0 3px 10px #0004;animation:ffBub .9s ease-in-out infinite alternate}
.ff-walker .ff-bubble{left:30%}
@keyframes ffBub{from{transform:translateX(-30%) translateY(0)}to{transform:translateX(-30%) translateY(-4px)}}
.ff-leg-l,.ff-leg-r,.ff-arm-l,.ff-arm-r{transform-box:view-box}
.ff-walking .ff-leg-l{animation:ffLegA .5s ease-in-out infinite alternate}
.ff-walking .ff-leg-r{animation:ffLegB .5s ease-in-out infinite alternate}
.ff-walking .ff-arm-l{animation:ffLegB .5s ease-in-out infinite alternate}
.ff-walking .ff-arm-r{animation:ffLegA .5s ease-in-out infinite alternate}
.ff-walking .ff-w-all{animation:ffBob .25s ease-in-out infinite alternate}
@keyframes ffLegA{from{transform:rotate(-26deg)}to{transform:rotate(26deg)}}
@keyframes ffLegB{from{transform:rotate(26deg)}to{transform:rotate(-26deg)}}
@keyframes ffBob{from{transform:translateY(0)}to{transform:translateY(-3px)}}
.ff-bengong .ff-pupil{transform:translateY(-3px);transition:transform .6s}
.ff-bengong .ff-w-head{animation:ffTilt 1.6s ease-in-out infinite alternate}
.ff-bengong .ff-mouth{rx:6px;ry:5px}
@keyframes ffTilt{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}
.ff-think .ff-arm-r{transform:rotate(150deg);transition:transform .5s}
.ff-think .ff-pupil{transform:translate(-3px,-3px)}
.ff-think .ff-w-head{transform:rotate(-8deg);transition:transform .5s}
.ff-elder{position:absolute;left:50%;bottom:0;height:min(62vh,420px);aspect-ratio:260/300;transform:translate(-50%,105%)}
.ff-elder-svg{height:100%;width:100%;display:block;overflow:visible;filter:drop-shadow(0 6px 14px #0006)}
.ff-bubble-elder{left:78%;bottom:78%;transform:none;animation:none;font-size:clamp(15px,3vmin,26px)}
.ff-e-larm{opacity:0;transform:translateY(120px);transition:transform .7s ease,opacity .4s}
.ff-e-head,.ff-e-feat,.ff-e-rhand,.ff-e-pupil{transition:transform .7s ease}
.ff-e-s1 .ff-e-head{transform:rotate(-9deg)}
.ff-e-s1 .ff-e-feat{transform:translateX(-14px)}
.ff-e-s1 .ff-e-pupil{transform:translateX(-5px)}
.ff-e-s2 .ff-e-head,.ff-e-s3 .ff-e-head{transform:rotate(9deg)}
.ff-e-s2 .ff-e-feat,.ff-e-s3 .ff-e-feat{transform:translateX(14px)}
.ff-e-s2 .ff-e-pupil,.ff-e-s3 .ff-e-pupil{transform:translateX(5px)}
.ff-e-s2 .ff-e-larm,.ff-e-s3 .ff-e-larm{opacity:1;transform:translateY(0)}
.ff-e-s2 .ff-e-mouth,.ff-e-s3 .ff-e-mouth{opacity:1}
.ff-e-s3 .ff-e-rhand{transform:rotate(62deg)}
.ff-e-s3 .ff-e-hand-m{animation:ffTick 2s linear infinite;transform-origin:0 0}
@keyframes ffTick{to{transform:rotate(360deg)}}
.ff-launcher{position:fixed;left:0;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:2147482000;display:flex;flex-direction:column;align-items:flex-start;gap:6px}
.ff-launcher[hidden]{display:none}
.ff-l-btn{width:40px;height:40px;border:0;border-radius:0 20px 20px 0;background:#ffffffee;box-shadow:0 2px 10px #0004;font-size:21px;line-height:1;cursor:pointer;opacity:.85;padding:0 4px 0 0}
.ff-l-btn:active{transform:scale(.94)}
.ff-menu{display:flex;flex-direction:column;gap:6px;align-items:stretch;background:#fffffff2;color:#222;padding:10px;border-radius:0 14px 14px 0;box-shadow:0 4px 16px #0005;max-width:min(88vw,340px)}
.ff-menu[hidden]{display:none}
.ff-menu .ff-songs input{width:100%;font-size:12px}
.ff-menu .ff-songs label{min-width:0}
@media (prefers-reduced-motion:reduce){.ff-walking .ff-leg-l,.ff-walking .ff-leg-r,.ff-bengong .ff-w-head{animation:none}}
`;

    // book193: dipakai tombol cepat F5-F8 di Studio -- mengembalikan {name, src} untuk dikirim ke Layar 2.
  function quick(id) { const e = LIST.filter((x) => x.id === id)[0]; return e ? { name: e.id, src: e.song ? getSongUrl(e.song) : "" } : null; }
  return { LIST, BUILD, quick, play, stopAll, endImage, endImageHide, getTimerEndFx, renderTimerEndControls, getImgOpts, configure, getVehicleOpts, getWordStyle, customWord, getText: () => (lastTextIn ? lastTextIn.value.trim() : ""), getAmenPos, showStatus, renderStudioControls, mountMediaLibraryLauncher, getSongUrl, setSongUrl };
})();

if (typeof window !== "undefined") {
  window.FunFX = FunFX;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => FunFX.mountMediaLibraryLauncher());
  else FunFX.mountMediaLibraryLauncher();
}
