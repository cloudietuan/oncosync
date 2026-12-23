/* Loading screen animation. Plain JS so it runs before the app bundle arrives. See #boot in index.html. */
(function () {
  var el = document.getElementById('boot');
  if (!el) return;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = false;
  try { seen = sessionStorage.getItem('oncosync-boot') === '1'; sessionStorage.setItem('oncosync-boot', '1'); } catch (e) { /* private mode */ }
  // The story page has its own opening, so don't make people sit through two.
  var doors = false;
  try { doors = location.pathname.replace(/\/$/, '') === '/about' && !location.hash && sessionStorage.getItem('oncosync-doors') !== '1'; } catch (e) { /* private mode */ }
  // The full build plays once per visit. After that the screen only stays for as long as loading really takes.
  var BUILD = 1500, minTime = calm || seen || doors ? 0 : BUILD + 350;
  var high = +el.dataset.high, low = +el.dataset.low, total = high + low;
  var canvas = el.querySelector('canvas'), count = el.querySelector('b'), g = canvas.getContext('2d');
  var W = 560, H = 220, dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.height = 'auto'; canvas.style.aspectRatio = W + '/' + H;
  var dots = [];
  for (var i = 0; i < total; i++) {
    var isHigh = i % 2 === 0, k = i >> 1, a = i * 2.39996;
    dots.push({ high: isHigh, u: k / ((isHigh ? high : low) - 1), sx: W / 2 + Math.cos(a) * (150 + (i * 37) % 190), sy: H / 2 + Math.sin(a) * (70 + (i * 23) % 110), at: (i / total) * 0.6 });
  }
  var start = performance.now(), ready = false, gone = false, raf = 0;
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function draw(now) {
    var ms = now - start, p = calm || seen ? 1 : Math.min(1, ms / BUILD), spin = calm ? 0.6 : ms / 700, landed = 0;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var pos = dots.map(function (d) {
      var t = ease(Math.max(0, Math.min(1, (p - d.at) / 0.4)));
      if (t > 0.98) landed++;
      var ang = d.u * Math.PI * 4 + spin + (d.high ? 0 : Math.PI);
      return { t: t, z: Math.cos(ang), x: d.sx + (30 + d.u * (W - 60) - d.sx) * t, y: d.sy + (H / 2 + Math.sin(ang) * 72 - d.sy) * t, high: d.high };
    });
    g.lineWidth = 1.5;
    for (var i = 0; i + 1 < pos.length; i += 4) {
      var m = Math.min(pos[i].t, pos[i + 1].t);
      if (m < 0.9) continue;
      g.strokeStyle = 'rgba(246,242,238,' + (m - 0.9) * 2.6 + ')';
      g.beginPath(); g.moveTo(pos[i].x, pos[i].y); g.lineTo(pos[i + 1].x, pos[i + 1].y); g.stroke();
    }
    pos.sort(function (a, b) { return a.z - b.z; }).forEach(function (d) {
      g.globalAlpha = Math.min(1, d.t * 3) * (0.62 + 0.38 * d.z);
      g.fillStyle = d.high ? '#8FA2F0' : '#F08A5D';
      g.beginPath(); g.arc(d.x, d.y, 5 + d.z * 1.8, 0, 6.2832); g.fill();
    });
    g.globalAlpha = 1;
    count.textContent = landed;
    if (!gone && !calm) raf = requestAnimationFrame(draw);
  }
  function leave() {
    if (gone) return;
    gone = true; el.classList.add('out');
    setTimeout(function () { cancelAnimationFrame(raf); el.remove(); }, calm ? 0 : 700);
  }
  function maybe() { if (ready) setTimeout(leave, Math.max(0, minTime - (performance.now() - start))); }
  window.addEventListener('oncosync:ready', function () { ready = true; maybe(); }, { once: true });
  // Click or press a key to skip the build. Never trap anyone if the app fails to start.
  function skip() { minTime = 0; maybe(); }
  el.addEventListener('click', skip); window.addEventListener('keydown', skip, { once: true });
  setTimeout(leave, 10000);
  draw(start);
})();
