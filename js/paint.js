/* The painted strokes: each one is laid when its place comes into view, then moves slowly, like a ribbon in water. The microphone on About plays its film while it is on screen.
   Nothing moves for people who ask for less motion, when data is being saved, or after the pause button. */
(function () {
  var mq = matchMedia('(prefers-reduced-motion: reduce)'), net = navigator.connection || {}, off = mq.matches || !!net.saveData, root = document.documentElement;
  try { off = off || sessionStorage.getItem('still') === '1'; } catch (e) {}
  if (!('IntersectionObserver' in window)) return;
  var cache = {}, all = [], loop = 0, last = 0, push = 0, sy = 0, N = 8, LAY = 1700;
  function picture(el) { var m = /url\("?([^")]+)"?\)/.exec(getComputedStyle(el).backgroundImage), u = m && m[1]; if (!u) return null; if (!cache[u]) cache[u] = new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = u; }); return cache[u]; }
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2; }
  function build(p) {
    if (p.c || p.busy) return; var src = picture(p.el); if (!src) return; p.busy = true;
    src.then(function (img) {
      p.busy = false; if (!p.near || off || p.c) return; var w = p.el.clientWidth, h = p.el.clientHeight; if (!w || !h) return;
      var k = Math.min(1.5, devicePixelRatio || 1), pad = p.bars ? 0 : Math.ceil(p.amp(h) + 2), c = document.createElement('canvas'), s = document.createElement('canvas'), fit = p.bars || p.mark ? Math.min(w / img.naturalWidth, h / img.naturalHeight) : 0, iw = fit ? img.naturalWidth * fit : w, ih = fit ? img.naturalHeight * fit : h, i, x, y;
      s.width = Math.round(w * k); s.height = Math.round(h * k); var q = s.getContext('2d', { willReadFrequently: false }); q.imageSmoothingQuality = 'high'; q.drawImage(img, (w - iw) * k, 0, iw * k, ih * k);
      c.width = s.width; c.height = s.height + Math.round(2 * pad * k); c.style.cssText = 'position:absolute;left:0;top:' + -pad + 'px;width:' + w + 'px;height:' + (h + 2 * pad) + 'px'; c.setAttribute('aria-hidden', 'true');
      if (!p.bars) {   // where the paint is in every slice, so that only paint is drawn; measured on a small copy
        var m = document.createElement('canvas'), mw = Math.ceil(s.width / N), mh = Math.min(120, s.height); m.width = mw; m.height = mh; var mx = m.getContext('2d', { willReadFrequently: true }); mx.drawImage(s, 0, 0, s.width / N, mh); var d = mx.getImageData(0, 0, mw, mh).data, f = s.height / mh; p.top = []; p.bot = [];
        for (x = 0; x < mw; x++) { var a = -1, b = -1; for (y = 0; y < mh; y++) if (d[(y * mw + x) * 4 + 3] > 0) { if (a < 0) a = y; b = y; } p.top.push(a < 0 ? 0 : Math.max(0, Math.floor((a - 2) * f))); p.bot.push(a < 0 ? 0 : Math.min(s.height, Math.ceil((b + 3) * f))); }
      }
      p.c = c; p.s = s; p.x = c.getContext('2d'); p.k = k; p.pad = Math.round(pad * k); p.w = w; p.h = h; p.off = (w - iw) * k; p.iw = iw * k; p.ih = ih * k; draw(p, performance.now()); p.el.appendChild(c); tick();
    }, function () { p.busy = false; });
  }
  function drop(p) { if (!p.c) return; p.c.remove(); p.c = p.s = p.x = null; if (!p.el.offsetParent) p.born = 0; }
  function draw(p, now) {
    var x = p.x, W = p.s.width, H = p.s.height, k = p.k, t = now / 1000, i, g = p.born ? Math.min(1, (now - p.born) / LAY) : 0; x.clearRect(0, 0, p.c.width, p.c.height); if (!g) return;
    if (p.bars) {   // the sound bars rise and fall, each at its own pace
      var B = p.bars, bw = p.iw * B[2]; for (i = 0; i < B[0]; i++) { var bx = p.off + p.iw * B[1] + i * bw, up = Math.max(0, Math.min(1, g * 2.2 - i / B[0])), z = Math.max(.24, .66 + .34 * (.6 * Math.sin(t * (1.9 + i % 4 * .37) + i * 1.9) + .4 * Math.sin(t * (3.1 - i % 3 * .4) + i * .8))) * ease(up); if (z > .01) x.drawImage(p.s, bx, 0, bw, p.ih, bx, p.ih * B[3] * (1 - z), bw, p.ih * z); }
      return;
    }
    var A = p.amp(p.h) * k, L = p.mark ? W * 1.7 : Math.max(560, p.w * .62) * k, a = 6.2832 / L, f = p.f, o = p.o + push, tip = g < 1 ? ease(g) * (W + 90 * k) : 0;
    for (var c = 0, j = 0; c < W; c += N, j++) {
      var h = p.bot[j] - p.top[j], m = Math.min(N, W - c); if (h <= 0) continue;
      if (tip) { var q = (tip - (p.back ? W - c : c)) / (90 * k); if (q <= 0) continue; x.globalAlpha = Math.min(1, q); }
      x.drawImage(p.s, c, p.top[j], m, h, c, p.pad + p.top[j] + A * (.66 * Math.sin(c * a - t * f + o) + .34 * Math.sin(c * a * 1.73 + t * f * .61 + o * 2)), m, h);
    }
    x.globalAlpha = 1;
  }
  function live() { return !off && !document.hidden && all.some(function (p) { return p.c && p.seen; }); }
  function tick() { if (!loop && live()) loop = requestAnimationFrame(step); }
  function step(now) { loop = 0; if (!live()) return; if (now - last > 30) { last = now; var to = scrollY * .0016; push += (to - sy) * .10; sy += (to - sy) * .10; for (var i = 0; i < all.length; i++) if (all[i].c && all[i].seen) draw(all[i], performance.now()); } loop = requestAnimationFrame(step); }
  function find(el) { for (var i = 0; i < all.length; i++) if (all[i].el === el) return all[i]; }
  var near = new IntersectionObserver(function (es) { es.forEach(function (e) { var p = find(e.target); p.near = e.isIntersecting; if (p.near) { if (!off) build(p); } else drop(p); }); }, { rootMargin: '300px 0px' });
  var seen = new IntersectionObserver(function (es) { es.forEach(function (e) { var p = find(e.target); p.seen = e.isIntersecting; if (e.intersectionRatio >= .12 && !p.born) p.born = performance.now() + p.wait; }); tick(); }, { threshold: [0, .12, .3] });
  // the microphone
  var mics = [], mic = new IntersectionObserver(function (es) { es.forEach(function (e) { mics.forEach(function (m) { if (m.el === e.target) { m.seen = e.intersectionRatio > .2; if (e.isIntersecting) e.target.classList.add('up'); } }); }); films(); }, { threshold: [0, .2, .4] });
  function films() { mics.forEach(function (m) { var v = m.v, go = m.seen && !off && !document.hidden; if (go) { if (!v.src) v.src = v.dataset.src; var q = v.play(); if (q) q.catch(function () {}); } else if (v.src) v.pause(); m.el.classList.toggle('on', go); }); }
  function mood() { root.classList.toggle('calm', off); root.classList.toggle('js-paint', !off); all.forEach(function (p) { p.host.classList.toggle('wet', !off); }); }
  function apply() { mood(); all.forEach(function (p) { if (off) drop(p); else if (p.near) build(p); }); films(); tick(); }
  function begin() {
    [].forEach.call(document.querySelectorAll('.paint i, .ground i, .sweep, .ribs'), function (el, i) {
      var k = el.classList, sign = k.contains('sign'), sound = sign && !!el.closest('#audio'), mark = k.contains('mark'); if (sign && !sound) return;
      var p = { el: el, host: k.contains('sweep') || k.contains('ribs') ? el : el.closest('.paint, .ground'), mark: mark, bars: sound ? [14, 15 / 900, 62 / 900, .5] : k.contains('ribs') ? [9, 0, 1 / 9, 30 / 66] : null, back: /gold|green|red|sweep/.test(el.className), wait: k.contains('ribs') ? 1100 : mark || sound ? 350 : 60, o: i * 1.37, f: .72 + i % 3 * .11, born: 0, near: false, seen: false, c: null, amp: function (h) { return mark ? 5 : k.contains('edge') ? Math.min(9, h * .05) : Math.max(6, Math.min(17, h * .04)); } }; all.push(p); near.observe(el); seen.observe(el);
    });
    [].forEach.call(document.querySelectorAll('.mic'), function (el) { mics.push({ el: el, v: el.querySelector('video'), seen: false }); mic.observe(el); });
    mood();
    // a pause button for keyboards and screen readers, wherever the page has none yet; the choice holds for the visit
    [].forEach.call(document.querySelectorAll('.page[data-page="blog"], .painted-doc.for-blog, body > main > .panel'), function (host) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'll-pause'; host.insertBefore(b, host.firstChild); function label() { b.textContent = off ? 'Play the moving background' : 'Pause the moving background'; }
      b.addEventListener('click', function () { var v = !off; try { sessionStorage.setItem('still', v ? '1' : '0'); } catch (e) {} dispatchEvent(new CustomEvent('still', { detail: v })); }); addEventListener('still', function () { setTimeout(label); }); label();
    });
    addEventListener('still', function (e) { off = !!e.detail; apply(); });
    if (mq.addEventListener) mq.addEventListener('change', function () { off = mq.matches; apply(); });
    document.addEventListener('visibilitychange', function () { films(); tick(); });
    var rt, lw = innerWidth; addEventListener('resize', function () { if (innerWidth === lw) return; lw = innerWidth; clearTimeout(rt); rt = setTimeout(function () { all.forEach(function (p) { if (p.c) { drop(p); build(p); } }); }, 200); });
    sy = scrollY * .0016;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin); else begin();
})();
