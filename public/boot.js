/*
 * Loading screen. Plain JS so it runs before the app bundle arrives. See #boot in index.html.
 * 65 dots, one per patient, come together as a strand of DNA that leans toward your cursor or finger.
 * When the page is ready the strand sets off like a snake, stretches out, rubs the dark away as it goes,
 * and ends up in the logo (or, on the story page, down the gap between the two doors).
 */
(function () {
  var el = document.getElementById('boot');
  if (!el) return;
  var root = document.documentElement;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = false;
  try { seen = sessionStorage.getItem('oncosync-boot') === '1'; sessionStorage.setItem('oncosync-boot', '1'); } catch (e) { /* private mode */ }
  // The full build plays once per visit. After that the screen only stays for as long as loading really takes.
  var quick = calm || seen, BUILD = 1300, EXIT = 1900, minTime = quick ? 0 : BUILD + 250;
  var high = +el.dataset.high, low = +el.dataset.low, total = high + low;
  var canvas = el.querySelector('canvas'), count = el.querySelector('b'), g = canvas.getContext('2d');
  var mask = document.createElement('canvas'), mg = mask.getContext('2d'), SMALL = 6;
  var W, H, L, A, dpr, path, T, end, dots = [];
  if (!quick) root.classList.add('booting');

  for (var i = 0; i < total; i++) {
    var isHigh = i % 2 === 0, a = i * 2.39996;
    dots.push({ side: isHigh ? 1 : -1, u: (i >> 1) / ((isHigh ? high : low) - 1), dx: Math.cos(a) * (150 + (i * 37) % 190), dy: Math.sin(a) * (90 + (i * 23) % 150), at: (i / total) * 0.6 });
  }

  /** A smooth line through the points, stored every 4px so any distance along it is quick to look up. */
  function trace(p) {
    var out = [p[0]], left = 4, last = p[0];
    for (var i = 0; i + 1 < p.length; i++) {
      var p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      for (var k = 1; k <= 160; k++) {
        var t = k / 160, tt = t * t, q = [0, 1].map(function (d) {
          return 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * tt + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * tt * t);
        });
        var step = Math.hypot(q[0] - last[0], q[1] - last[1]);
        while (step >= left) {
          var f = left / step;
          last = [last[0] + (q[0] - last[0]) * f, last[1] + (q[1] - last[1]) * f];
          out.push(last); step -= left; left = 4;
        }
        left -= step; last = q;
      }
    }
    return out;
  }
  function start() { var x = (W - L) / 2, y = H * 0.44; return [0, 1, 2, 3, 4].map(function (k) { return [x + (L * k) / 4, y]; }); }
  function measure() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight; L = Math.min(560, W * 0.84); A = Math.min(70, L * 0.17);
    canvas.width = W * dpr; canvas.height = H * dpr;
    mask.width = Math.ceil(W / SMALL); mask.height = Math.ceil(H / SMALL);
    mg.fillStyle = '#1E1C1B'; mg.fillRect(0, 0, mask.width, mask.height);
    path = trace(start());
  }
  /** Works out where the strand should end up now that the page behind is there. */
  function route() {
    var doors = document.querySelector('.lux-doors'), logo = null, w = function (x, y) { return [W * x, H * y]; };
    document.querySelectorAll('.rd-brand .rd-logo').forEach(function (n) { var r = n.getBoundingClientRect(); if (!logo && r.width) logo = [r.left + r.width / 2, r.top + r.height / 2]; });
    var p = start().concat([w(0.92, 0.27), w(0.74, 0.15), w(0.6, 0.4), w(0.62, 0.74), w(0.36, 0.87), w(0.1, 0.62)]);
    if (doors) p = p.concat([w(0.15, 0.22), [W * 0.34, -30], [W * 0.46, -80], [W / 2, 0], w(0.5, 0.25), w(0.5, 0.5), w(0.5, 0.75), [W / 2, H + 70]]);
    else p = p.concat([w(0.17, 0.32), logo || [W * 0.1, -80]]);
    path = trace(p); T = (path.length - 1) * 4; end = doors ? T - H - 90 : T;
    return !!doors;
  }
  function at(s) {
    var k = Math.max(0, Math.min(path.length - 1.001, s / 4)), n = k | 0, f = k - n, p = path[n], q = path[n + 1];
    var a = path[Math.max(0, n - 2)], b = path[Math.min(path.length - 1, n + 3)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, -(b[1] - a[1]) / d, (b[0] - a[0]) / d];
  }
  function clamp(t) { return t < 0 ? 0 : t > 1 ? 1 : t; }
  function soft(t) { t = clamp(t); return t * t * (3 - 2 * t); }
  function glide(t) { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); }

  var began = performance.now(), last = began, spin = 0, push = 0, ready = false, leaving = 0, toDoors = false, gone = false, raf = 0, trail = [];
  var hand = { x: 0, y: 0, on: 0, want: 0, px: 0, py: 0 };

  function draw(now) {
    var dt = Math.min(0.05, Math.max(0, now - last) / 1000), p = quick ? 1 : clamp((now - began) / BUILD), q = leaving ? clamp((now - leaving) / EXIT) : 0;
    last = now; push *= Math.exp(-dt * 2.5); spin += calm ? 0 : dt * (1.5 + push + q * 5);
    hand.on += (hand.want * (1 - soft(q * 4)) - hand.on) * Math.min(1, dt * 7); hand.x += (hand.px - hand.x) * Math.min(1, dt * 9); hand.y += (hand.py - hand.y) * Math.min(1, dt * 9);
    var m = soft(q / 0.32), head = leaving ? L + (T - L) * glide(q / 0.84) : L, tail = leaving ? end * glide((q - 0.2) / 0.8) : 0, len = Math.max(1, head - tail);
    var amp = A + ((W < 600 ? 13 : 17) - A) * m, twist = 4 * Math.PI * (1 - m) + m * Math.max(6, (len / 210) * 2 * Math.PI);

    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (leaving) {
      // Rub the dark away along the way it has been. Older parts of the trail are wider.
      for (var s = trail.length * 45; s <= head; s += 45) trail.push([at(s), now]);
      mg.globalCompositeOperation = 'destination-out'; mg.beginPath();
      trail.forEach(function (d) { var r = (24 + (now - d[1]) * 0.42) / SMALL, x = d[0][0] / SMALL, y = d[0][1] / SMALL; mg.moveTo(x + r, y); mg.arc(x, y, r, 0, 6.2832); });
      mg.fill();
      g.globalAlpha = 1 - soft((q - 0.55) / 0.3);
    }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(mask, 0, 0, W, H); g.globalAlpha = 1;

    function spot(u, side) {
      var o = at(tail + u * len), th = u * twist - spin + (side < 0 ? Math.PI : 0), thin = 1 - m * (1 - soft(Math.min(u / 0.14, (1 - u) / 0.2)));
      if (leaving && !toDoors) thin *= clamp((T - tail - u * len) / 160);
      var r = amp * thin * Math.sin(th), near = hand.on * Math.exp(-Math.pow((o[0] - hand.x) / 120, 2)) * Math.max(-130, Math.min(130, hand.y - o[1])) * 0.75;
      return { x: o[0] + o[2] * r, y: o[1] + o[3] * r + near, z: Math.cos(th) * (0.4 + 0.6 * thin) };
    }
    var landed = 0, pos = dots.map(function (d) {
      var t = 1 - Math.pow(1 - clamp((p - d.at) / 0.4), 3), o = spot(d.u, d.side);
      if (t > 0.98) landed++;
      return { t: t, z: o.z, side: d.side, x: W / 2 + d.dx + (o.x - W / 2 - d.dx) * t, y: H * 0.44 + d.dy + (o.y - H * 0.44 - d.dy) * t };
    });
    var joined = soft((p - 0.8) / 0.2), i;
    g.lineCap = 'round'; g.lineWidth = 1.6; g.globalAlpha = joined * 0.55; g.strokeStyle = '#A99BE8'; g.beginPath();
    for (i = 0; i + 1 < pos.length; i += 2) { g.moveTo(pos[i].x, pos[i].y); g.lineTo(pos[i + 1].x, pos[i + 1].y); }
    g.stroke();
    var N = Math.max(60, Math.min(260, Math.round(len / 7)));
    [false, true].forEach(function (front) {
      [1, -1].forEach(function (side) {
        g.beginPath();
        for (var k = 0, was = spot(0, side); k < N; k++) { var nx = spot((k + 1) / N, side); if (was.z >= 0 === front) { g.moveTo(was.x, was.y); g.lineTo(nx.x, nx.y); } was = nx; }
        g.globalAlpha = joined * (0.35 + 0.6 * m) * (front ? 1 : 0.6); g.lineWidth = (front ? 3.6 : 2.4); g.strokeStyle = side > 0 ? '#6F83EC' : '#EE7F50'; g.stroke();
      });
      pos.forEach(function (d) {
        if (d.z >= 0 !== front) return;
        g.globalAlpha = Math.min(1, d.t * 3) * (0.62 + 0.38 * d.z); g.fillStyle = d.side > 0 ? '#8FA2F0' : '#F08A5D';
        g.beginPath(); g.arc(d.x, d.y, (5 + d.z * 1.8) * (1 - 0.32 * m), 0, 6.2832); g.fill();
      });
    });
    g.globalAlpha = 1;
    if (count.textContent !== String(landed)) count.textContent = landed;
    if (q === 1) finish();
    if (!calm && el.isConnected) raf = requestAnimationFrame(draw);
  }
  /** It has arrived: tell the page, so the logo or the doors can pick it up from here. */
  function finish() {
    if (gone) return;
    gone = true; root.classList.remove('booting');
    window.dispatchEvent(new Event('oncosync:landed'));
    el.classList.add('out', 'gone');
    setTimeout(function () { cancelAnimationFrame(raf); el.remove(); }, calm ? 0 : 420);
  }
  function leave() {
    if (gone || leaving) return;
    if (quick || !ready) { finish(); return; }
    toDoors = route(); leaving = performance.now(); el.classList.add('out');
    setTimeout(finish, EXIT + 900); // background tabs pause the drawing
  }
  function maybe() { if (ready) setTimeout(leave, Math.max(0, minTime - (performance.now() - began))); }
  window.addEventListener('oncosync:ready', function () { ready = true; maybe(); }, { once: true });
  // Click or press a key to skip the build. Never trap anyone if the app fails to start.
  function skip() { minTime = 0; maybe(); }
  function reach(e) {
    if (!hand.want) { hand.x = e.clientX; hand.y = e.clientY; }
    push = Math.min(14, push + Math.hypot(e.clientX - hand.px, e.clientY - hand.py) * (hand.want ? 0.05 : 0));
    hand.px = e.clientX; hand.py = e.clientY; hand.want = 1;
  }
  el.addEventListener('pointermove', reach); el.addEventListener('pointerdown', reach);
  el.addEventListener('pointerleave', function () { hand.want = 0; });
  el.addEventListener('click', skip); window.addEventListener('keydown', skip, { once: true });
  window.addEventListener('resize', function () { if (!gone && !leaving) measure(); });
  setTimeout(leave, 10000);
  measure(); draw(began);
})();
