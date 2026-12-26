/* Renders the audience page from data/audience.json. Inline SVG and HTML, no libraries. */
(async function () {
  // inside the website the title and the tabs stand under its bar from the first moment
  if (window.parent !== window && !new URLSearchParams(location.search).has('standalone')) document.documentElement.classList.add('embedded');
  { const h = +new URLSearchParams(location.search).get('h'); if (h > 400) { document.documentElement.classList.add('low'); document.documentElement.style.setProperty('--wh', h + 'px'); } }      // the height of a low window around the frame
  // a where-request that arrives before the page has rendered is kept and answered once it has
  let pendingWhere = null, onWhere = null;
  if (window.parent !== window) addEventListener('message', e => { if (e.data && e.data.type === 'sd-audience-where') { if (onWhere) onWhere(e); else pendingWhere = e; } });
  // nobody waits for ever: without the map the page shows its numbers alone. What a broken line has kept back is asked for again, soon at first, then at longer intervals, and at once when the browser says that the line is there
  const json = (url, ms) => { const c = window.AbortController ? new AbortController() : null, t = c && setTimeout(() => c.abort(), ms); return fetch(url, { cache: 'no-store', ...(c && { signal: c.signal }) }).then(r => r.json()).catch(() => null).finally(() => clearTimeout(t)); };
  const pause = ms => new Promise(r => { const end = () => { clearTimeout(t); removeEventListener('online', end); r(); }, t = setTimeout(end, ms); addEventListener('online', end); });
  const fetched = async (url, ms, tries, first, lost) => { for (let i = 0; i < tries; i++) { const d = await (!i && first ? Promise.race([first, new Promise(r => setTimeout(r, ms, null))]) : json(url, ms)); if (d) return d; if (i === 1 && lost) lost(); if (i < tries - 1) await pause([1000, 2000, 4000, 8000, 15000][i] || 30000); } return null; };
  let sorry = null;
  const none = () => { if (window.parent !== window) parent.postMessage({ type: 'sd-audience-none' }, '*'); sorry = document.createElement('p'); sorry.className = 'lost'; sorry.textContent = 'The numbers could not be loaded. Please try again in a moment.'; document.querySelector('.scene .wrap').append(sorry); };
  const world = fetched('data/world.json', 20000, 5), D = await fetched('data/audience.json', 40000, 60, window.DATA && DATA.audience, none);
  if (!D) return;
  if (sorry) { sorry.remove(); if (window.parent !== window) { parent.postMessage({ type: 'sd-audience-here' }, '*'); await new Promise(r => setTimeout(r, 160)); } }      // the page around it had put its own words in this place; the board has a size again only once they are gone
  const fmt = new Intl.NumberFormat('en-GB');
  const n = v => fmt.format(Math.round(v));
  const near = v => v >= 1000 ? Math.round(v / 100) * 100 : v >= 100 ? Math.round(v / 10) * 10 : Math.round(v), about = v => '≈ ' + n(near(v));
  const pc = v => v > 0 && v < 0.1 ? '<0.1%' : (Math.round(v * 10) / 10).toFixed(1) + '%';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const T = iso => new Date(iso + 'T00:00:00').getTime();
  const dm = iso => { const d = new Date(iso + 'T00:00:00'); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const $ = sel => document.querySelector(sel);
  // the browser can drop a smooth scroll in the first seconds after a load, so if nothing moved, go there directly
  const scrollPage = to => { const y0 = scrollY, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; window.scrollTo({ top: to, behavior: reduced ? 'auto' : 'smooth' }); if (!reduced) setTimeout(() => { if (Math.abs(scrollY - y0) < 2 && Math.abs(to - y0) > 2) window.scrollTo({ top: to, behavior: 'auto' }); }, 240); };
  const EMBEDDED = window.parent !== window && !new URLSearchParams(location.search).has('standalone');
  const NS = 'http://www.w3.org/2000/svg';
  const el = (parent, tag, attrs = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; parent.appendChild(e); return e; };
  const niceMax = v => { const p = Math.pow(10, Math.floor(Math.log10(Math.max(1, v)))); const m = v / p; return ([1, 1.2, 1.6, 2, 2.4, 3.2, 4, 6, 8, 10].find(s => m <= s) || 10) * p; };
  const width = host => Math.max(280, Math.floor(host.getBoundingClientRect().width || 280));
  const short = v => v >= 1000 ? (v / 1000).toString().replace(/\.0$/, '') + 'K' : String(v);

  function table(card, caption, head, rows, visible) {
    const wasOpen = card.querySelector('details.tbl')?.open;
    card.querySelectorAll('table.vh, details.tbl').forEach(x => x.remove());
    const html = `<table${visible ? '' : ' class="vh"'}><caption>${esc(caption)}</caption><thead><tr>${head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${typeof c === 'number' ? n(c) : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    if (visible) { const d = document.createElement('details'); d.className = 'tbl'; if (wasOpen) d.open = true; d.innerHTML = `<summary>Show the data</summary><div class="scroll">${html}</div>`; card.appendChild(d); }
    else card.insertAdjacentHTML('beforeend', html);
  }

  const PHONE = () => matchMedia('(max-width: 640px)').matches;
  // rows that change places before your eyes: once they have come to rest, the list itself is put in the order in which they stand, for the Tab key and for a voice that reads it. The row that is chosen just then stays where it is
  let rested = 0; const inOrder = (list, rows) => { clearTimeout(rested); rested = setTimeout(() => { if (!list.isConnected || [...list.children].filter(x => rows.includes(x)).every((x, i) => x === rows[i])) return; const f = rows.indexOf(document.activeElement); if (f < 0) { rows.forEach(x => list.appendChild(x)); return; } rows.slice(0, f).forEach(x => list.insertBefore(x, rows[f])); let p = rows[f]; rows.slice(f + 1).forEach(x => { p.after(x); p = x; }); }, 900); };

  // the total stands there as soon as it is known; on a slow line the map and everything else come after it
  if (/^#?(all)?$/.test(location.hash) && !window.wish && await Promise.race([world.then(() => false), new Promise(r => setTimeout(r, 80, true))])) {
    const all = D.video.total_views + D.audio.total_plays_downloads + (D.website ? D.website.total_impressions : 0), clock = `<div class="clock"><span class="mo">${dm(D.video.period_start)} to ${dm(D.audio.period_end)}</span><span class="su">${n(all)}</span><span class="what">listeners and viewers</span></div>`;
    $('.sc[data-view="all"]').innerHTML = PHONE() ? `<div class="year ph"><div class="fold">${clock}</div></div>` : `<div class="year"><div class="open stage"><div class="say">${clock}</div></div></div>`;
  }
  const WORLD = await world;

  // ─── MOTION: the numbers do the moving ───
  // Nothing plays before it is on the screen, everything plays once, and whoever asked for less motion gets the end state.
  const CALM = matchMedia('(prefers-reduced-motion: reduce)');
  let still = CALM.matches;      // also true while printing
  const ease = p => 1 - Math.pow(1 - p, 4), soft = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  function run(ms, step, curve = ease) {
    if (still) { step(1, 1); return () => {}; }
    let id, t0 = 0, off = false;
    const f = t => { if (off) return; if (!t0) t0 = t; const p = Math.min(1, (t - t0) / ms); step(curve(p), p); if (p < 1) id = requestAnimationFrame(f); };
    step(0, 0); id = requestAnimationFrame(f); return () => { off = true; cancelAnimationFrame(id); };
  }
  // what a chart does when its card comes into view, and again when its tab is opened again
  const plays = new Map();
  const seen = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting || e.intersectionRatio < .18 && e.intersectionRect.height < 160) return; const c = e.target; seen.unobserve(c); c.classList.add('play'); (plays.get(c) || []).forEach(f => f()); }), { threshold: [0, .02, .04, .08, .12, .18] }) : null;
  function onPlay(host, rest, play) {
    const c = host.closest('.card, .kpi, .sc');
    if (!c || still || !seen || c.closest('.settled')) { rest(); return; }
    if (!host._p) { host._p = {}; plays.set(c, (plays.get(c) || []).concat(() => host._p.play && host._p.play())); }
    host._p.play = play;
    if (c.classList.contains('play')) play(); else if (play.ready) play.ready();
  }
  // fold a long list on a phone: the first rows stay, the tail opens on a chevron
  function fold(container, keep) {
    if (!PHONE() || !container) return;
    const rows = [...container.querySelectorAll('li')].filter(li => !li.classList.contains('heads') && !li.classList.contains('sep'));
    keep = 5; if (rows.length <= keep + 3) return;
    rows.slice(keep).forEach(li => li.classList.add('tail'));
    container.classList.add('trunc');
    const b = document.createElement('button'), title = container.closest('.card').querySelector('h2').textContent;
    b.type = 'button'; b.className = 'more'; b.textContent = 'See all'; b.setAttribute('aria-label', 'See all: ' + title); b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', () => openSheet(container, title));
    container.insertAdjacentElement('afterend', b);
  }
  // list of label, bar, value. Bars start at a common left edge. scale: 100 for shares, or the largest value for rankings.
  function list(host, rows, opts = {}) {
    const scale = opts.scale === 'max' ? Math.max(...rows.filter(r => !r.sep).map(r => r.v), 1e-9) : 100;
    const nums = rows.some(r => r.count !== undefined);
    host.innerHTML = `<ul class="list${opts.small ? ' small' : ''}${opts.cols ? ' cols' : ''}${opts.tight ? ' tight' : ''}${nums ? ' nums' : ''}${opts.rank ? ' ranked' : ''}">${rows.map((r, i) => r.sep ? '<li class="sep" aria-hidden="true"></li>' :
      `<li class="${r.muted ? 'muted' : ''}" style="--i:${Math.min(i, 12)}">${opts.rank && !r.muted ? `<span class="rk">${i + 1}</span>` : ''}<span class="n">${esc(r.label)}</span>${opts.cols && r.v / scale < .012 ? '<span class="t none"></span>' : `<span class="t"><span class="f${r.v > 0 ? ' nz' : ''}" style="--w:${Math.max(0, Math.min(100, r.v / scale * 100)).toFixed(2)}%"></span></span>`}${nums ? `<span class="c">${r.count === undefined ? '' : (r.est ? '≈ ' : '') + n(r.count)}</span>` : ''}<span class="v">${r.text}</span></li>`).join('')}</ul>`;
  }

  // daily chart: an area for the total, and optionally a second line for one component
  function daily(host, series, opts = {}) {
    host.innerHTML = '';
    if (series.length < 2) return;
    const W = width(host), H = opts.h || 200, m = { l: 46, r: 12, t: 12, b: 26 };
    const s = el(document.createDocumentFragment(), 'svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img', 'aria-label': opts.label || '' });
    const total = opts.total || 'count', part = opts.part;
    const t0 = T(series[0].date), t1 = T(series[series.length - 1].date);
    const ymax = niceMax(Math.max(1, ...series.map(r => r[total] || 0)) * 1.05);
    const x = t => m.l + (t - t0) / (t1 - t0) * (W - m.l - m.r), y = v => H - m.b - v / ymax * (H - m.t - m.b);
    for (let i = 0; i <= 4; i++) { const v = ymax / 4 * i; el(s, 'line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: i ? 'grid' : 'base' }); el(s, 'text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, short(v)); }
    let d = new Date(series[0].date + 'T00:00:00'); d.setDate(1); d.setMonth(d.getMonth() + 1);
    const every = Math.max(1, Math.ceil((t1 - t0) / 2629800000 * 36 / (W - m.l - m.r)));
    for (let k = 0; d.getTime() <= t1; k++) { if (k % every) { d.setMonth(d.getMonth() + 1); continue; } el(s, 'text', { x: x(d.getTime()), y: H - 8, 'text-anchor': 'middle' }, MON[d.getMonth()] + (d.getMonth() === 0 && W >= 480 ? ' ' + d.getFullYear() : '')); d.setMonth(d.getMonth() + 1); }
    const path = key => series.map((r, i) => (i ? 'L' : 'M') + x(T(r.date)).toFixed(1) + ',' + y(r[key] || 0).toFixed(1)).join('');
    const id = 'cl' + Math.random().toString(36).slice(2, 8), cp = el(s, 'clipPath', { id }), cr = el(cp, 'rect', { x: 0, y: 0, width: W, height: H }), g = el(s, 'g', { 'clip-path': `url(#${id})` });
    el(g, 'path', { d: path(total) + `L${x(t1).toFixed(1)},${y(0).toFixed(1)}L${x(t0).toFixed(1)},${y(0).toFixed(1)}Z`, class: 'area' + (part ? ' b' : '') });
    el(g, 'path', { d: path(total), class: 'line' + (part ? ' b' : '') });
    if (part) el(g, 'path', { d: path(part), class: 'line' });
    // the point rides the line while it draws; afterwards the mouse or a finger reads any day
    const pts = series.map(r => ({ x: x(T(r.date)), v: r[total] || 0, d: r.date })), last = pts[pts.length - 1];
    const hair = el(s, 'line', { x1: 0, x2: 0, y1: m.t, y2: H - m.b, class: 'hair' }), dot = el(s, 'circle', { cx: last.x, cy: y(last.v), r: 4, class: 'end-dot' }), lab = el(s, 'text', { class: 'end-val' }), day = el(s, 'text', { class: 'end-day' });
    const put = (p, live) => {
      const left = p.x > W * .55, tx = left ? p.x - 10 : p.x + 10, ty = live === 2 ? m.t + 34 : Math.max(m.t + 10, y(p.v) - 10);
      dot.setAttribute('cx', p.x); dot.setAttribute('cy', y(p.v));
      [lab, day].forEach(t => { t.setAttribute('x', tx); t.setAttribute('text-anchor', left ? 'end' : 'start'); });
      lab.setAttribute('y', ty); lab.textContent = p.v > 0 || live ? n(p.v) : '';
      day.setAttribute('y', ty - 20); day.textContent = live === 2 ? (opts.week ? '7 days to ' : '') + dm(p.d) : opts.week && !live ? 'last 7 days' : '';
      hair.style.opacity = live === 2 ? 1 : 0; hair.setAttribute('x1', p.x); hair.setAttribute('x2', p.x);
    };
    const at = xx => { let a = 0, b = pts.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (pts[c].x <= xx) a = c; else b = c; } const k = Math.max(0, Math.min(1, (xx - pts[a].x) / Math.max(1e-6, pts[b].x - pts[a].x))); return { x: xx, v: pts[a].v + (pts[b].v - pts[a].v) * k, d: pts[a].d }; };
    let stop = () => {}, busy = false;
    const rest = () => { cr.setAttribute('width', W); put(last, 0); };
    const play = () => { stop(); busy = true; stop = run(2000, (e, p) => { if (p >= 1 || p === undefined) { busy = false; rest(); return; } const xx = m.l + (last.x - m.l) * e; cr.setAttribute('width', xx + 1); dot.setAttribute('cx', xx); dot.setAttribute('cy', y(at(xx).v)); }, soft); };
    play.ready = () => { cr.setAttribute('width', 0); put(last, 0); dot.setAttribute('cx', -20); };
    const read = e => { if (busy) return; const b = s.getBoundingClientRect(), xx = (e.clientX - b.left) / b.width * W; let k = 0, best = 1e9; pts.forEach((p, i) => { const d = Math.abs(p.x - xx); if (d < best) { best = d; k = i; } }); put(pts[k], 2); };
    s.addEventListener('pointermove', read); s.addEventListener('pointerdown', read);
    s.addEventListener('pointerleave', () => { if (!busy) put(last, 0); });
    host.appendChild(s); onPlay(host, rest, play);
  }

  // monthly columns with an optional second label line
  function columns(host, rows, opts = {}) {
    host.innerHTML = '';
    // on a phone the columns render wider than the card and the card scrolls sideways, so every month keeps a readable label
    // narrow columns at any width: the chart renders wider than the card and the card scrolls sideways
    const hostW = width(host), W = hostW / rows.length < 52 ? Math.max(hostW, rows.length * 56) : hostW, H = opts.h || 200, m = { l: 4, r: 4, t: 24, b: 38 };
    const s = el(document.createDocumentFragment(), 'svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img', 'aria-label': opts.label || '' });
    const max = Math.max(1, ...rows.map(r => r.count)), slot = Math.min(168, (W - m.l - m.r) / rows.length), bw = Math.min(96, slot * .72), x0 = m.l + (W - m.l - m.r - slot * rows.length) / 2;
    const y = v => H - m.b - v / max * (H - m.t - m.b);
    el(s, 'line', { x1: m.l, x2: W - m.r, y1: y(0), y2: y(0), class: 'base' });
    rows.forEach((r, i) => {
      const xx = x0 + (i + .5) * slot - bw / 2, note = opts.note ? opts.note(r) : '';
      el(s, 'rect', { x: xx, y: y(r.count), width: bw, height: Math.max(0, y(0) - y(r.count)), rx: 2, class: 'col' + (note ? ' part' : ''), style: `--i:${i}` });
      el(s, 'text', { x: xx + bw / 2, y: y(r.count) - 6, 'text-anchor': 'middle', class: 'val', style: `--i:${i}` }, n(r.count));
      if (slot < 44) {
        el(s, 'text', { x: xx + bw / 2, y: H - 25, 'text-anchor': 'middle' }, MON[+r.month.slice(5) - 1]);
        el(s, 'text', { x: xx + bw / 2, y: H - 13, 'text-anchor': 'middle', class: 'yy' }, r.month.slice(2, 4));
        if (note) el(s, 'text', { x: i === 0 ? Math.max(0, xx - 6) : i === rows.length - 1 ? Math.min(W, xx + bw + 6) : xx + bw / 2, y: H - 2, 'text-anchor': i === 0 ? 'start' : i === rows.length - 1 ? 'end' : 'middle', class: 'note' }, note);
      } else {
        el(s, 'text', { x: xx + bw / 2, y: H - 22, 'text-anchor': 'middle' }, MON[+r.month.slice(5) - 1] + (slot < 90 ? ' ' + r.month.slice(2, 4) : ' ' + r.month.slice(0, 4)));
        if (note) { const edge = slot < 78; el(s, 'text', { x: edge && i === 0 ? Math.max(1, xx - 6) : edge && i === rows.length - 1 ? Math.min(W - 1, xx + bw + 6) : xx + bw / 2, y: H - 7, 'text-anchor': edge && i === 0 ? 'start' : edge && i === rows.length - 1 ? 'end' : 'middle', class: 'note' }, note); }
      }
    });
    if (W > hostW) { s.style.width = W + 'px'; s.style.maxWidth = 'none'; host.classList.add('wide'); } else host.classList.remove('wide');
    host.appendChild(s);
  }

  const V = D.video, A = D.audio;
  const SPAN = `${dm(V.period_start)} to ${dm(A.period_end)}`, upTo = iso => `${dm(V.period_start)} to ${dm(iso)}`, isoOf = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const vPeriod = `${dm(V.period_start)} to ${dm(V.period_end)}`, aPeriod = `${dm(A.period_start)} to ${dm(A.period_end)}`;
  const kpi = (l, v, s) => `<div class="kpi"><p class="l">${l}</p><p class="v">${v}</p><p class="s">${s}</p></div>`;
  const dayOf = iso => +iso.slice(8);
  const byMonth = days => { const m = new Map(); days.forEach(d => { const k = d.date.slice(0, 7), r = m.get(k) || { month: k, count: 0, part: 0 }; r.count += d.spotify + d.other; r.part += d.spotify; m.set(k, r); }); return [...m.values()]; };
  const monthNote = (r, start, end) => r.month === start.slice(0, 7) && dayOf(start) > 1 ? `from ${dayOf(start)} ${MON[+start.slice(5, 7) - 1]}` : r.month === end.slice(0, 7) ? `to ${dayOf(end)} ${MON[+end.slice(5, 7) - 1]}` : '';

  function scene(view, v, what, per, also, series, o) {
    if (PHONE()) { scenePhone(view, v, what, per, also, o); return; }
    const box = $(`.sc[data-view="${view}"]`);
    box.innerHTML = `<div class="open"><div class="say"><span class="per">${per}</span><span class="big">${v}</span><span class="what">${what}</span>${also.length ? `<div class="also">${also.map(a => `<div><b>${a[0]}</b><span>${a[1]}</span></div>`).join('')}</div>` : ''}</div><div class="line-host"></div></div>`;
    const keys = o.part ? [o.total, o.part] : ['count'], seven = series.map((r, i) => { const w = { date: r.date }; keys.forEach(k => { w[k] = 0; for (let j = Math.max(0, i - 6); j <= i; j++) w[k] += series[j][k] || 0; }); return w; });
    daily(box.querySelector('.line-host'), seven, { ...o, label: o.label.replace('per day', 'in seven days'), week: true, h: 440 });
  }

  function renderVideo() {
    scene('video', n(V.total_views), 'YouTube views', vPeriod, [[n(V.subscribers), 'subscribers']], V.daily, { label: 'Views per day', months: V.monthly, from: V.period_start, to: V.period_end });
    const tot = V.total_views;
    $('#v-summary').innerHTML = kpi('Views', n(tot), vPeriod) + kpi('Subscribers', n(V.subscribers), `on ${dm(V.subscribers_as_of)}`);

    list($('#v-geo'), V.geography.map(g => ({ label: g.name, v: g.views / tot * 100, count: g.est ? near(g.views) : g.views, est: g.est, text: pc(g.views / tot * 100) })), { small: true, cols: true, scale: 'max', rank: true });
    fold($('#v-geo .list'), 10);
    table($('#v-geo-card'), 'Views by country', ['Country', 'Views', 'Share %'], V.geography.map(g => [g.name, g.est ? near(g.views) : g.views, (g.views / tot * 100).toFixed(2)]));

    const male = V.age_gender.reduce((a, b) => a + b.male_pct, 0), female = V.age_gender.reduce((a, b) => a + b.female_pct, 0);
    const est = p => Math.round(p / 100 * tot / 100) * 100;
    list($('#v-age'), [{ label: 'Male', v: male, count: est(male), est: true, text: pc(male) }, { label: 'Female', v: female, count: est(female), est: true, text: pc(female) }, { sep: true }]
      .concat(V.age_gender.map(b => ({ label: b.band + ' years', v: b.male_pct + b.female_pct, count: est(b.male_pct + b.female_pct), est: true, text: pc(b.male_pct + b.female_pct) }))));
    $('#v-age-card').querySelectorAll('.foot').forEach(x => x.remove());
    $('#v-age-card').insertAdjacentHTML('beforeend', `<p class="foot">Numbers marked ≈ are close estimates.</p>`);
    table($('#v-age-card'), 'Share of views by gender and age', ['Group', 'Share %'], [['Male', male.toFixed(2)], ['Female', female.toFixed(2)]].concat(V.age_gender.map(b => [b.band, (b.male_pct + b.female_pct).toFixed(2)])));

    list($('#v-dev'), V.devices.map(d => ({ label: d.name, v: d.views / tot * 100, count: d.views, text: pc(d.views / tot * 100) })).concat([{ sep: true }, { label: 'Not reported', v: V.devices_other / tot * 100, count: V.devices_other, text: pc(V.devices_other / tot * 100), muted: true }]));
    table($('#v-dev-card'), 'Views by device type', ['Device', 'Views'], V.devices.map(d => [d.name, d.views]).concat([['Not reported', V.devices_other]]));

    if (0) $('#v-daily-p').innerHTML = `Views per day · <b>${vPeriod}</b>`;
    $('#v-daily-foot').hidden = V.daily_series_sum === tot;
    $('#v-daily-foot').innerHTML = `YouTube's totals table reports <b>${n(tot)}</b> views; its daily table sums to ${n(V.daily_series_sum)}.`;
    table($('#v-daily-card'), 'Views per day', ['Date', 'Views'], V.daily.map(r => [r.date, r.count]));

    list($('#v-cc'), V.captions.map(c => ({ label: c.name, v: c.views / tot * 100, count: c.views, text: pc(c.views / tot * 100) })).concat(V.captions_other > 5 ? [{ sep: true }, { label: 'Not reported', v: V.captions_other / tot * 100, count: V.captions_other, text: pc(V.captions_other / tot * 100), muted: true }] : []), { small: true, tight: true });
    fold($('#v-cc .list'), 8);
    table($('#v-cc-card'), 'Views by subtitle language', ['Captions', 'Views'], V.captions.map(c => [c.name, c.views]).concat([['Not reported', V.captions_other]]));

    columns($('#v-month'), V.monthly, { label: 'Views per month', h: 269, note: r => monthNote(r, V.period_start, V.period_end) });
    table($('#v-month-card'), 'Views by month', ['Month', 'Views'], V.monthly.map(r => [r.month, r.count]));

    $('#v-sub-p').innerHTML = `<b>${dm(V.subscriber_series[0].date)} to ${dm(V.subscriber_series[V.subscriber_series.length - 1].date)}</b>`;
    daily($('#v-sub'), V.subscriber_series.map(r => ({ date: r.date, count: r.subscribers })), { label: 'Subscribers over time', h: 216 });
    table($('#v-sub-card'), 'Subscribers by day', ['Date', 'Subscribers'], V.subscriber_series.map(r => [r.date, r.subscribers]));
  }

  function renderAudio() {
    scene('audio', n(A.total_plays_downloads), 'podcast plays and downloads', aPeriod, [[n(A.spotify_plays), 'on Spotify'], [n(A.other_downloads), 'in other apps']], A.daily_split.map(r => ({ date: r.date, total: r.spotify + r.other, spotify: r.spotify })), { total: 'total', part: 'spotify', label: 'Plays and downloads per day', months: byMonth(A.daily_split), from: A.period_start, to: A.period_end });
    const tot = A.total_plays_downloads, P = A.audience_page;
    $('#a-summary').innerHTML = kpi('Plays and downloads', n(tot), aPeriod) + kpi('On Spotify', n(A.spotify_plays), pc(A.spotify_plays / tot * 100) + ' of the total') + kpi('Downloads in other apps', n(A.other_downloads), pc(A.other_downloads / tot * 100) + ' of the total, via the RSS feed');

    list($('#a-geo'), A.geography_pct.map(g => ({ label: g.name, v: g.pct, text: pc(g.pct) })), { small: true, cols: true, scale: 'max', rank: true });
    fold($('#a-geo .list'), 10);
    table($('#a-geo-card'), 'Audio by country', ['Country', 'Share %'], A.geography_pct.map(g => [g.name, g.pct.toFixed(2)]));

    $('#a-age-p').innerHTML = `Spotify listeners, all time · Spotify audience page`;
    list($('#a-age'), P.gender.filter(g => g.pct > 0).map(g => ({ label: g.label, v: g.pct, text: pc(g.pct) })).concat([{ sep: true }]).concat(P.age.filter(b => b.band !== 'Unknown').map(b => ({ label: b.band + ' years', v: b.pct, text: pc(b.pct) }))));
    table($('#a-age-card'), 'Spotify listeners by gender and age', ['Group', 'Share %'], P.gender.map(g => [g.label, g.pct]).concat(P.age.map(b => [b.band, b.pct])));

    $('#a-apps-p').innerHTML = `All platforms, all time · Spotify audience page`;
    list($('#a-apps'), P.apps.map(a => ({ label: a.name, v: a.pct, text: pc(a.pct) })));
    table($('#a-apps-card'), 'Listening apps', ['App', 'Share %'], P.apps.map(a => [a.name, a.pct]));
    if (P.devices) { $('#a-dev-card').hidden = false; $('#a-dev-p').innerHTML = `All platforms, all time · Spotify audience page`; list($('#a-dev'), P.devices.map(a => ({ label: a.name.replace('MacOS', 'macOS'), v: a.pct, text: pc(a.pct) }))); table($('#a-dev-card'), 'Devices', ['Device', 'Share %'], P.devices.map(a => [a.name, a.pct])); }

    $('#a-daily-p').innerHTML = `Per day · <b>${aPeriod}</b>`;
    const split = A.daily_split.map(r => ({ date: r.date, total: r.spotify + r.other, spotify: r.spotify }));
    if (0) daily($('#a-daily'), split, { total: 'total', part: 'spotify', label: 'Plays and downloads per day, all platforms, with Spotify plays as a second line', h: 190 });
    $('#a-daily-legend').innerHTML = `<span><i style="background:var(--ink-mute)"></i>Plays and downloads, all platforms <b>${n(tot)}</b></span><span><i style="background:var(--crimson)"></i>Of which plays on Spotify <b>${n(A.spotify_plays)}</b></span>`;
    table($('#a-daily-card'), 'Plays and downloads per day', ['Date', 'All platforms', 'On Spotify'], split.map(r => [r.date, r.total, r.spotify]));

  }

  function renderWebsite() {
    const Wb = D.website; if (!Wb) return;
    scene('website', n(Wb.total_impressions), 'impressions in Google Search', `${dm(Wb.period_start)} to ${dm(Wb.period_end)}`, [], Wb.daily, { label: 'Impressions per day', months: Wb.monthly, from: Wb.period_start, to: Wb.period_end });
    const tot = Wb.total_impressions, per = `${dm(Wb.period_start)} to ${dm(Wb.period_end)}`;
    $('#w-summary').innerHTML = kpi('Impressions in Google Search', n(tot), per);
    list($('#w-geo'), Wb.countries.map(g => ({ label: g.name, v: g.impressions / tot * 100, text: pc(g.impressions / tot * 100) })), { small: true, cols: true, scale: 'max', rank: true });
    fold($('#w-geo .list'), 10);
    table($('#w-geo-card'), 'Impressions by country', ['Country', 'Impressions', 'Share %'], Wb.countries.map(g => [g.name, g.impressions, (g.impressions / tot * 100).toFixed(2)]));
    list($('#w-dev'), Wb.devices.map(d => ({ label: d.name, v: d.impressions / tot * 100, text: pc(d.impressions / tot * 100) })));
    table($('#w-dev-card'), 'Impressions by device', ['Device', 'Impressions'], Wb.devices.map(d => [d.name, d.impressions]));
    columns($('#w-month'), Wb.monthly, { label: 'Impressions per month', h: 176, note: r => monthNote(r, Wb.period_start, Wb.period_end) });
    table($('#w-month-card'), 'Impressions by month', ['Month', 'Impressions'], Wb.monthly.map(r => [r.month, r.count]));
  }

  // ─── THE YEAR ON THE MAP ───
  // Week by week: a country lights up with its first view, its circle grows with every view, the leading countries
  // overtake each other, and the bars below are the weeks themselves. Drag them to go to any week.
  let yearStop = null, sought = '';
  function year(box, rows, o) {
    if (yearStop) yearStop();
    const { RP, R, vt, sumAt, names } = o, K = RP.dates.length - 1, q = s => box.querySelector(s);
    const lerp = (a, t) => { const i = Math.floor(t); return i >= K ? a[K] : a[i] + (a[i + 1] - a[i]) * (t - i); };
    const C = rows.map(r => { const s = RP.countries[r.name] || null, g = document.getElementById('t-p-' + r.id); return { r, s, g, pv: g && g.querySelector('.pv'), glow: g && g.querySelector('.glow') }; });
    const lands = new Map([...box.querySelectorAll('.land.on')].map(p => [p.dataset.n, p])), waves = q('.waves');
    // the map flies to a region: the lights keep their size on the screen while the land grows under them
    const map = q('.map'), WHOLE = [0, 0, WORLD.w, WORLD.h], home = document.createElement('button'); let vb = WHOLE, unit = 1, zoomed = '', endFly = () => {};
    const look = b => { vb = b; const u = Math.max(b[2] / WORLD.w, b[3] / WORLD.h); unit = u * (1 + .7 * (1 - u)); map.setAttribute('viewBox', b.map(x => x.toFixed(2)).join(' ')); map.style.setProperty('--line', (u * .8).toFixed(3)); C.forEach(c => { if (c.g) { const [x, y] = WORLD.pins[c.r.name]; c.g.setAttribute('transform', `translate(${x} ${y}) scale(${unit.toFixed(4)})`); } }); };
    let only = null;
    const mark = nm => { const on = k => !!nm && (only && nm === zoomed ? k === only.r.name : UN[nm].includes(k)); box.classList.toggle('pointing', !!nm); lands.forEach((p, k) => p.classList.toggle('hot', on(k))); C.forEach(c => c.g && c.g.classList.toggle('hot', on(c.r.name))); };
    const open = (nm, c) => {
      zoomed = nm; only = c || null; box.classList.toggle('zoomed', !!nm); box.classList.add('flying'); race.forEach(g => g.li.setAttribute('aria-pressed', String(g.name === nm))); mark(nm); endFly(); nameLights(map, [], vb, 14);
      let to = nm ? VIEWBOX[nm] : WHOLE; if (c) { const [x, y] = WORLD.pins[c.r.name], p = lands.get(c.r.name); let w = 150; if (p) { try { const b = p.getBBox(); w = Math.max(130, Math.min(430, Math.max(b.width, b.height * 2.1) * 1.6)); } catch (e) {} } to = [x - w / 2, y - w * .216, w, w * .432]; }
      const a = vb; endFly = run(900, (e, p) => { look(a.map((x, i) => x + (to[i] - x) * e)); if (p < 1) return; box.classList.toggle('flying', !!nm); if (nm) nameLights(map, C.filter(x => regionOf(x.r.name) === nm && (x.g || x === c)).sort((x, y) => (y === c) - (x === c) || y.r.total - x.r.total).map(x => ({ name: x.r.name, main: x === c, text: x === c ? `${x.r.name}  ${x.r.est ? about(x.r.total) : n(x.r.total)}` : x.r.name, r: x.r.v ? R(x.r.v) * .62 : 4 })), to, 14, W => [W - 130, 0, W, 54]); litNames(map, RP, now); }, soft);
    };
    flyTo = id => { const c = C.find(x => x.r.id === id); if (!c || !WORLD.pins[c.r.name] || !regionOf(c.r.name)) return; halt(); if (now < K) draw(K); open(regionOf(c.r.name), c); };
    home.type = 'button'; home.className = 'home'; home.textContent = 'World'; home.addEventListener('click', () => open('')); q('.mapwrap').appendChild(home);
    // the regions of the world, always all of them; pointing at one shows where it is, a click goes there
    const race = byRegion(RP).sort((a, b) => b.val(K) - a.val(K)), ol = q('.race'), rest = document.createElement('div'), row = (nm, bar) => `<span class="n">${nm}</span><span class="c"></span>${bar ? '<span class="b"><i></i></span>' : ''}`; ol.style.setProperty('--n', race.length);
    race.forEach(g => { const li = document.createElement('li'); li.innerHTML = row(`${g.name}<small>${howMany(names, g.name)}</small>`, true); ol.appendChild(li); g.li = li; g.num = li.querySelector('.c'); g.bar = li.querySelector('i');
      li.tabIndex = 0; li.setAttribute('role', 'button');
      li.addEventListener('mouseenter', () => mark(g.name)); li.addEventListener('mouseleave', () => mark(zoomed)); li.addEventListener('focus', () => mark(g.name)); li.addEventListener('blur', () => mark(zoomed));
      li.addEventListener('click', () => open(zoomed === g.name && !only ? '' : g.name)); li.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(zoomed === g.name && !only ? '' : g.name); } if (e.key === 'Escape') open(''); }); });
    ol.removeAttribute('aria-hidden'); ol.setAttribute('role', 'group'); ol.setAttribute('aria-label', 'Regions');
    rest.className = 'rest'; rest.innerHTML = REMAINING; ol.after(rest);
    // the weeks
    const track = q('.track'), go = q('.go'), wk = sumAt.map((v, k) => v - (k ? sumAt[k - 1] : 0)), top = Math.max(...wk);      // true to scale, like every other chart here
    const t0 = T(RP.dates[0]), t1 = T(RP.dates[K]), marks = [], long = track.clientWidth || 1000; const d = new Date(RP.dates[0] + 'T00:00:00'); d.setDate(1);
    for (; d.getTime() <= t1; d.setMonth(d.getMonth() + 1)) { const p = Math.max(0, (d.getTime() - t0) / (t1 - t0)) * 100; if (p < 98) { if (marks.length && (p - marks[marks.length - 1][0]) * long / 100 < 36) marks.pop(); marks.push([p, MON[d.getMonth()]]); } }
    const months = marks.map(([p, m]) => `<span style="left:${p.toFixed(2)}%">${m}</span>`).join('');
    track.innerHTML = `<span class="weeks">${wk.map(v => `<i style="--h:${Math.max(.05, v / top).toFixed(3)}"></i>`).join('')}</span><span class="head"></span><span class="months" aria-hidden="true">${months}</span>`;
    track.setAttribute('aria-valuemin', 0); track.setAttribute('aria-valuemax', K);
    const bars = [...track.querySelectorAll('.weeks i')], head = track.querySelector('.head'), mo = q('.mo'), su = q('.su');
    let now = -1, whole = -1, moving = false, raf = 0, sorted = -9;
    // the first time they simply stand in their places; from then on they change places before your eyes
    const placed = f => { const first = sorted < -1; if (first) ol.classList.add('set'); f(); if (first) { void ol.offsetWidth; ol.classList.remove('set'); } };
    const rank = t => { const L = race.map(g => [g.val(t), g.li]).sort((a, b) => b[0] - a[0]).map(x => x[1]); placed(() => L.forEach((x, k) => x.style.setProperty('--y', k))); inOrder(ol, L); sorted = t; };

    function draw(t, live) {
      now = t; const end = t >= K, w = Math.min(K, Math.floor(t));
      box.classList.toggle('ended', end);
      C.forEach(c => { if (!c.g) return; const v = c.s ? lerp(c.s, t) : 0; if (c.pv) { const q = v > 0 ? R(v / vt * 100) : 0; c.pv.setAttribute('r', (q * .62).toFixed(2)); c.glow.setAttribute('r', (q * 3.4).toFixed(2)); } c.g.classList.toggle('in', v > 0 || end); });
      if (w !== whole) {
        lands.forEach((p, nm) => { const s = RP.countries[nm]; p.classList.toggle('lit', end || !!(s && s[w] > 0)); });
        bars.forEach((b, i) => b.classList.toggle('past', i <= w));
        // a ripple only where a country really grew that week
        if (live && w > 0) C.forEach(c => {
          if (!c.g || !c.s) return;
          const gain = c.s[w] - c.s[w - 1];
          if (gain > 140 && gain > .04 * c.s[w]) { const [x, y] = WORLD.pins[c.r.name], e = el(waves, 'circle', { cx: x, cy: y, r: (R(c.s[w] / vt * 100) * unit).toFixed(1), class: 'wave' }); setTimeout(() => e.remove(), 1000); }
        });
        const dt = RP.dates[w];
        track.setAttribute('aria-valuenow', w); track.setAttribute('aria-valuetext', `${upTo(dt)}, ${n(sumAt[w])}`);
        mo.textContent = end ? SPAN : upTo(dt);
        whole = w; litNames(map, RP, t);
      }
      if (Math.abs(t - sorted) > .2 || end) rank(t);
      const vals = race.map(g => g.val(t)), mx = Math.max(1, ...vals), all = end ? sumAt[K] : lerp(sumAt, t);
      race.forEach((c, k) => { c.num.textContent = end ? about(vals[k]) : n(vals[k]); c.bar.style.transform = `scaleX(${(vals[k] / mx).toFixed(4)})`; });
      const left = Math.max(0, all - vals.reduce((a, x) => a + x, 0)); rest.querySelector('.c').textContent = end ? about(left) : n(left); su.textContent = n(all); head.style.left = (t / K * 100) + '%';
    }

    const face = () => {
      go.innerHTML = moving ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 5.6v12.8L19 12z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      go.setAttribute('aria-label', moving ? 'Pause' : 'Play the year'); box.classList.toggle('moving', moving);
    };
    const halt = () => { moving = false; cancelAnimationFrame(raf); face(); };
    const start = () => {
      let t = now >= K ? 0 : now, prev = 0;
      if (t === 0) { whole = -1; draw(0); }
      moving = true; face();
      const secs = 13;
      const f = ts => {
        if (!moving || !box.isConnected) return;
        // the first weeks go a little slower, so the eye can find the map before it fills
        if (prev) t += Math.min(80, ts - prev) / 1000 * K / secs * (.55 + .7 * Math.min(1, t / (K * .4)));
        prev = ts;
        if (t >= K) { draw(K); halt(); return; }
        draw(t, true); raf = requestAnimationFrame(f);
      };
      raf = requestAnimationFrame(f);
    };
    go.addEventListener('click', () => { if (!moving) return start(); halt(); draw(now); });
    const seek = e => { const b = track.getBoundingClientRect(); halt(); draw(Math.max(0, Math.min(K, (e.clientX - b.left) / b.width * K))); };
    track.addEventListener('pointerdown', e => { track.setPointerCapture(e.pointerId); track.classList.add('drag'); seek(e); });
    track.addEventListener('pointermove', e => { if (track.classList.contains('drag')) seek(e); });
    ['pointerup', 'pointercancel'].forEach(x => track.addEventListener(x, () => track.classList.remove('drag')));
    track.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4, PageDown: -4, Home: -99, End: 99 }[e.key]; if (!k) return; e.preventDefault(); halt(); draw(Math.max(0, Math.min(K, Math.round(now) + k))); });
    face(); yearStop = halt;
    draw(K);      // the total stands there at once; the year runs when somebody presses play
  }

  // ─── THE PHONE ───
  // Its own page, made for one thumb: the whole world fits, a tap flies to a region or a country, the months are wide
  // enough to press, and every long list stays short until it is opened full screen with a search.
  // the seven regional groups the United Nations reports the global goals by (UN Statistics Division, M49)
  const UN = {
    'Central and Southern Asia': ['Afghanistan', 'Bangladesh', 'Bhutan', 'India', 'Iran', 'Kazakhstan', 'Kyrgyzstan', 'Maldives', 'Nepal', 'Pakistan', 'Sri Lanka', 'Tajikistan', 'Turkmenistan', 'Uzbekistan'],
    'Europe and Northern America': ['Albania', 'Andorra', 'Austria', 'Belarus', 'Belgium', 'Bosnia and Herzegovina', 'Bulgaria', 'Canada', 'Croatia', 'Czechia', 'Denmark', 'Estonia', 'Finland', 'France', 'Germany', 'Greece', 'Hungary', 'Iceland', 'Ireland', 'Italy', 'Kosovo', 'Latvia', 'Lithuania', 'Luxembourg', 'Malta', 'Moldova', 'Montenegro', 'Netherlands', 'North Macedonia', 'Norway', 'Poland', 'Portugal', 'Romania', 'Russia', 'Serbia', 'Slovakia', 'Slovenia', 'Spain', 'Sweden', 'Switzerland', 'Ukraine', 'United Kingdom', 'United States'],
    'Northern Africa and Western Asia': ['Algeria', 'Armenia', 'Azerbaijan', 'Bahrain', 'Cyprus', 'Egypt', 'Georgia', 'Iraq', 'Israel', 'Jordan', 'Kuwait', 'Lebanon', 'Libya', 'Morocco', 'Oman', 'Palestine', 'Qatar', 'Saudi Arabia', 'Sudan', 'Syria', 'Tunisia', 'Turkey', 'United Arab Emirates', 'Yemen'],
    'Sub-Saharan Africa': ['Angola', 'Benin', 'Botswana', 'Burkina Faso', 'Burundi', 'Cameroon', 'Chad', 'DR Congo', 'Djibouti', 'Eritrea', 'Ethiopia', 'Gabon', 'Gambia', 'Ghana', 'Guinea', 'Ivory Coast', 'Kenya', 'Liberia', 'Madagascar', 'Malawi', 'Mali', 'Mauritania', 'Mauritius', 'Mozambique', 'Namibia', 'Niger', 'Nigeria', 'Rwanda', 'Senegal', 'Sierra Leone', 'Somalia', 'South Africa', 'South Sudan', 'Tanzania', 'Togo', 'Uganda', 'Zambia', 'Zimbabwe'],
    'Eastern and South-Eastern Asia': ['Brunei', 'Cambodia', 'China', 'Hong Kong', 'Indonesia', 'Japan', 'Laos', 'Macao', 'Malaysia', 'Mongolia', 'Myanmar', 'Philippines', 'Singapore', 'South Korea', 'Taiwan', 'Thailand', 'Timor-Leste', 'Vietnam'],
    Oceania: ['Australia', 'Fiji', 'New Zealand', 'Papua New Guinea', 'Samoa', 'Tonga', 'Vanuatu'],
    'Latin America and the Caribbean': ['Argentina', 'Bahamas', 'Barbados', 'Belize', 'Bolivia', 'Brazil', 'Chile', 'Colombia', 'Costa Rica', 'Cuba', 'Dominican Republic', 'Ecuador', 'El Salvador', 'Guatemala', 'Guyana', 'Haiti', 'Honduras', 'Jamaica', 'Mexico', 'Nicaragua', 'Panama', 'Paraguay', 'Peru', 'Suriname', 'Trinidad and Tobago', 'Uruguay', 'Venezuela']
  };
  const VIEWBOX = { World: [150, 0, 800, 432], 'Central and Southern Asia': [596, 42, 200, 192], 'Europe and Northern America': [150, 0, 480, 180], 'Northern Africa and Western Asia': [452, 72, 226, 138], 'Sub-Saharan Africa': [436, 158, 240, 222], 'Eastern and South-Eastern Asia': [716, 56, 196, 222], Oceania: [782, 262, 172, 160], 'Latin America and the Caribbean': [176, 118, 240, 314] };
  const regionOf = nm => Object.keys(UN).find(k => UN[k].includes(nm)) || '';
  // what each region adds to the big number, week by week: its views, its share of the audio and its searches
  function byRegion(RP) {
    const K = RP.dates.length - 1, Wb = D.website, lerp = (a, t) => { const i = Math.floor(t); return i >= K ? a[K] : a[i] + (a[i + 1] - a[i]) * (t - i); }, add = (l, f) => l.reduce((s, x) => s + f(x), 0);
    return Object.keys(UN).map(name => {
      const has = x => UN[name].includes(x.name), v = V.geography.filter(has), a = add(A.geography_pct.filter(has), x => x.pct) / 100 * A.total_plays_downloads, w = Wb ? add(Wb.countries.filter(has), x => x.impressions) : 0, end = add(v, x => x.views) + a + w;
      return { name, end, val: t => t >= K ? end : add(v, x => RP.countries[x.name] ? lerp(RP.countries[x.name], t) : 0) + a * lerp(RP.audio, t) / RP.audio[K] + (w ? w * lerp(RP.web, t) / RP.web[K] : 0) };
    });
  }
  const howMany = (names, g) => { const k = names.filter(x => regionOf(x) === g).length; return `${k} ${k === 1 ? 'country' : 'countries'}`; };
  const GLOBE = '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="32" cy="32" r="28"/><ellipse cx="32" cy="32" rx="11.5" ry="28"/><path d="M32 4v56M4 32h56M8.6 17.5c6.4 3.4 14.6 5.2 23.4 5.2s17-1.8 23.4-5.2M8.6 46.5c6.4-3.4 14.6-5.2 23.4-5.2s17 1.8 23.4 5.2"/></g></svg>';
  const REMAINING = '<span class="n">Remaining</span><span class="c"></span><small>YouTube hides small numbers</small>';
  const SHORT = { 'United Arab Emirates': 'UAE', 'United Kingdom': 'UK', 'United States': 'US' };
  // names beside the lights of an opened region: the largest first, each on the side where there is room
  function nameLights(map, list, vb, size, free) {
    const g = map.querySelector('.names') || el(map, 'g', { class: 'names', 'aria-hidden': 'true' }); g.replaceChildren(); g.classList.toggle('in', !!list.length); if (!list.length) return;
    const W = map.clientWidth || 390, H = map.clientHeight || 210, u = Math.max(vb[2] / W, vb[3] / H), ox = vb[0] - (W * u - vb[2]) / 2, oy = vb[1] - (H * u - vb[3]) / 2;
    // two neighbours a few pixels apart: the northern one is set first, so there is room for both
    { const a = list.findIndex(c => c.name === 'Palestine'), b = list.findIndex(c => c.name === 'Israel'); if (a > b && b >= 0 && !list[b].main) list.splice(b, 0, list.splice(a, 1)[0]); }
    const dots = list.filter(c => WORLD.pins[c.name]).map(c => { const [x, y] = WORLD.pins[c.name]; return [(x - ox) / u, (y - oy) / u, c]; }), hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const lights = dots.map(([x, y]) => [x - 5, y - 5, x + 5, y + 5]), taken = free ? [free(W, H)] : [], put = [];
    dots.forEach(([x, y, c], i) => { const brief = c.main ? c.text : SHORT[c.name] || c.text; for (const [text, crowd] of [[c.text, false], [brief, false]].concat((i < 8 || c.name === 'Israel' || c.name === 'Palestine') && (c.main || brief.length * size * .55 < 62) ? [[brief, true]] : [])) {
      const w = text.length * size * .55 + 2, h = size * 1.15, gap = 5 + (c.r || 3);
      for (const [a, b, an, tx] of [[x + gap, y - h / 2, 'start', x + gap], [x - gap - w, y - h / 2, 'end', x - gap], [x - gap - w, y - h / 2 - 7, 'end', x - gap], [x + gap, y - h / 2 - 7, 'start', x + gap], [x - gap - w, y - h / 2 + 7, 'end', x - gap], [x + gap, y - h / 2 + 7, 'start', x + gap], [x - w / 2, y - gap - h, 'middle', x], [x - w / 2, y + gap, 'middle', x]]) {
        const box = [a, b + 2.9, a + w, b + h - 2.9]; if (a < 8 || a + w > W - 8 || b < 6 || b + h > H - 6 || taken.some(t => hit(t, box)) || (!crowd && lights.some((t, k) => k !== i && hit(t, box)))) continue;
        taken.push(c.main ? [a - 5, b - 2, a + w + 5, b + h + 2] : box); put.push({ c, i, text, x, y, a, b, w, h, gap, an, tx, crowd }); return;
      }
    } });
    // where two names touch, one of them moves by a few pixels, or to the other side of its light; a name that finds no better place stays where it is
    const ink = (o, a = o.a, b = o.b) => [a - 1, b + 2, a + o.w - 1, b + o.h - .8];
    for (let k = 0; k < 2; k++) put.forEach(o => {
      const rest = put.filter(q => q !== o).map(q => ink(q)); if (o.c.main || !rest.some(t => hit(t, ink(o)))) return; const side = o.an === 'middle' ? [] : [[o.x + o.gap, 'start', o.x + o.gap], [o.x - o.gap - o.w, 'end', o.x - o.gap]].filter(s => s[1] !== o.an);
      for (const [a, an, tx, b0, D] of [[o.a, o.an, o.tx, o.b, [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]], ...side.map(s => [...s, o.y - o.h / 2, [0, -4, 4, -7, 7, -10, 10]])]) for (const d of D) {
        const b = b0 + d, q = ink(o, a, b); if (a < 8 || a + o.w > W - 8 || b < 6 || b + o.h > H - 6 || Math.abs(b + o.h / 2 - o.y) > 14 && an !== 'middle' || rest.some(t => hit(t, q)) || free && hit(free(W, H), q) || !o.crowd && lights.some((t, n) => n !== o.i && hit(t, [a, b + 2.9, a + o.w, b + o.h - 2.9]))) continue;
        Object.assign(o, { a, b, an, tx }); return;
      }
    });
    put.forEach(({ c, text, b, h, an, tx }) => el(g, 'text', { 'data-n': c.name, x: (ox + tx * u).toFixed(2), y: (oy + (b + h * .79) * u).toFixed(2), 'text-anchor': an, 'font-size': (size * u).toFixed(3), 'stroke-width': (3.4 * u).toFixed(3), class: c.main ? 'main' : '' }, text));
    [...g.children].reverse().forEach(x => { const c = x.cloneNode(true); c.classList.add('halo'); g.prepend(c); });      // every outline lies under every letter
  }
  // a name is there only while its country is lit
  const litNames = (map, RP, t) => { const K = RP.dates.length - 1, w = Math.min(K, Math.floor(t)); map.querySelectorAll('.names text').forEach(x => { const s = RP.countries[x.dataset.n]; x.style.opacity = t >= K || (s && s[w] > 0) ? '' : 0; }); };
  let flyTo = null;   // set by the map, used by the lists
  // back up to the map. Safari drops its own smooth scroll when the page gets shorter on the way, so every step is set here
  let rose = 0; const hold = ms => { document.body.classList.add('rising'); clearTimeout(rose); rose = setTimeout(() => document.body.classList.remove('rising'), ms); };
  const rise = () => { if (EMBEDDED) { const b = $('#scene').getBoundingClientRect(); parent.postMessage({ type: 'sd-audience-scroll', top: b.top + scrollY, height: b.height }, '*'); return; } const y = scrollY; hold(y > 0 ? 800 : 480); if (y > 0) run(520, e => window.scrollTo({ top: y * (1 - e), behavior: 'instant' }), soft); };

  // a long list, full screen, with a search
  const sheet = document.createElement('dialog'); sheet.className = 'sheet';
  sheet.innerHTML = `<div class="grab"><i></i><h2></h2><button type="button" class="x" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div><input type="search" placeholder="Search" aria-label="Search the list" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="rows"></div>`;
  document.body.appendChild(sheet); sheet.querySelector('h2').id = 'sheet-h'; sheet.setAttribute('aria-labelledby', 'sheet-h');
  const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[‘’]/g, "'").toLowerCase();
  // other names a country is looked for by
  const ALSO = { 'United States': ['us', 'usa', 'america', 'united states of america'], 'United Kingdom': ['uk', 'britain', 'great britain', 'england', 'scotland', 'wales', 'northern ireland'], 'United Arab Emirates': ['uae', 'emirates'], 'Ivory Coast': ["cote d'ivoire"], 'Turkey': ['turkiye'], 'Czechia': ['czech republic'], 'Netherlands': ['holland'], 'DR Congo': ['drc', 'democratic republic of the congo', 'democratic republic of congo', 'congo-kinshasa'], 'Myanmar': ['burma'], 'Eswatini': ['swaziland'] };
  const finds = (name, w) => plain(name).includes(w) || !!w && (ALSO[name] || []).some(x => x.startsWith(w));
  function closeSheet(then) {
    if (!sheet.open) return;
    const end = () => { sheet.classList.remove('leave'); sheet.style.transform = ''; sheet.close(); if (then) then(); };
    if (still) { end(); return; }
    sheet.classList.add('leave'); setTimeout(end, 220);
  }
  function openSheet(container, title, only) {
    // Safari before 15.4 and Firefox before 98 do not know such windows: the list opens where it stands
    if (!sheet.showModal) { const card = container.closest('.card') || container; card.style.setProperty('display', 'block', 'important'); [container, ...container.querySelectorAll('.trunc')].forEach(x => x.classList.add('open')); card.scrollIntoView(); return; }
    const first = container.matches('.list') ? container : container.querySelector('.list'), ul = document.createElement('ul');
    ul.className = first.className.replace(/\b(trunc|open)\b/g, '');
    const heads = first.querySelector('.heads'); if (heads) ul.appendChild(heads.cloneNode(true));
    container.querySelectorAll('li:not(.heads):not(.sep)').forEach(li => { if (only && !only(li.querySelector('.n').textContent)) return; const c = li.cloneNode(true); if (only) c.querySelector('.rk').textContent = ul.querySelectorAll('li:not(.heads)').length + 1; c.removeAttribute('id'); c.classList.remove('tail', 'hit'); ul.appendChild(c); });
    sheet.querySelector('h2').textContent = title; const f = sheet.querySelector('input'), body = sheet.querySelector('.rows'); f.value = '';
    body.replaceChildren(ul); body.insertAdjacentHTML('beforeend', '<p class="none" role="status" hidden>No match</p>');
    f.oninput = () => { const s = plain(f.value.trim()); let hit = 0; ul.querySelectorAll('li:not(.heads)').forEach(li => { const on = finds(li.querySelector('.n').textContent, s); li.hidden = !on; hit += on; }); body.querySelector('p.none').hidden = hit > 0; body.scrollTop = 0; };
    document.documentElement.classList.add('held'); sheet.showModal(); body.scrollTop = 0; sheet.querySelector('.x').focus({ preventScroll: true }); listed();
  }
  // on a phone the page round the dashboard keeps a step for an open region and one for the open list, so that Back closes them one after the other
  let leave = null;      // the way back from the open region to the world
  function listed() { const deep = (leave && document.body.dataset.view === 'all' ? 1 : 0) + (sheet.open ? 1 : 0); if (window.parent !== window) parent.postMessage({ type: 'sd-audience-list', open: deep > 0, deep }, '*'); }
  if (window.parent !== window) addEventListener('message', e => { if (e.source !== parent || !e.data || e.data.type !== 'sd-audience-shut') return; if (sheet.open) closeSheet(e.data.to === 0 && leave ? () => leave && leave() : null); else if (leave) leave(); });
  sheet.addEventListener('close', () => { document.documentElement.classList.remove('held'); listed(); });
  sheet.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
  sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('.x')) closeSheet(); });
  // the sheet also follows a finger down
  { const g = sheet.querySelector('.grab'); let y0 = null, dy = 0;
    g.addEventListener('pointerdown', e => { if (e.target.closest('.x')) return; y0 = e.clientY; dy = 0; g.setPointerCapture(e.pointerId); sheet.classList.add('drag'); });
    g.addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); sheet.style.transform = `translateY(${dy}px)`; });
    ['pointerup', 'pointercancel'].forEach(t => g.addEventListener(t, () => { if (y0 === null) return; y0 = null; sheet.classList.remove('drag'); if (dy > 90) closeSheet(); else sheet.style.transform = ''; })); }
  // a row of the countries list, in the page or in the sheet, flies to that country
  const rowGo = e => { if (!flyTo) return; const li = e.target.closest('li[data-pin]'); if (!li || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); const go = () => { flyTo(+li.dataset.pin); rise(); }; if (sheet.open) closeSheet(go); else go(); };
  ['click', 'keydown'].forEach(t => { sheet.addEventListener(t, rowGo); $('#t-geo-card').addEventListener(t, rowGo); });

  // press or drag along a row of columns: the page still scrolls up and down under the same finger
  function slideOn(track, count, move, tap) {
    let x0 = 0, on = false, far = false;
    const at = e => { const b = track.getBoundingClientRect(); return Math.max(0, Math.min(count - 1e-6, (e.clientX - b.left) / b.width * count)); };
    track.addEventListener('pointerdown', e => { try { track.setPointerCapture(e.pointerId); } catch (x) {} x0 = e.clientX; on = true; far = false; });
    track.addEventListener('pointermove', e => { if (!on) return; if (!far && Math.abs(e.clientX - x0) < 7) return; far = true; move(at(e)); });
    track.addEventListener('pointerup', e => { if (on && !far) tap(at(e)); on = false; });
    track.addEventListener('pointercancel', () => { on = false; });
  }

  const phoneYear = rows => `<div class="year ph"><div class="fold"><div class="clock"><span class="mo"></span><span class="su"></span><span class="what" role="status">listeners and viewers</span><button type="button" class="go"></button></div>
      <div class="mapwrap stage"><svg class="map" viewBox="${VIEWBOX.World.join(' ')}" role="img" aria-label="World map: every country that watches or listens is lit, and a larger light means a larger audience"><defs><linearGradient id="landg" gradientUnits="userSpaceOnUse" x1="120" y1="0" x2="${WORLD.w - 60}" y2="${WORLD.h}"><stop offset="0" stop-color="#7C5AA0"/><stop offset=".5" stop-color="#9A5A93"/><stop offset="1" stop-color="#C2607A"/></linearGradient><radialGradient id="lamp"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".85"/><stop offset=".28" stop-color="#F2C14A" stop-opacity=".38"/><stop offset="1" stop-color="#EDBE3A" stop-opacity="0"/></radialGradient></defs><path class="land off" d="${WORLD.land}"/>${Object.entries(WORLD.lands || {}).map(([nm, d]) => `<path class="land on" data-n="${esc(nm)}" d="${d}"/>`).join('')}${rows.filter(r => WORLD.pins[r.name]).map(r => `<g class="pin" id="t-p-${r.id}"><circle class="glow"/><circle class="pv"/></g>`).join('')}</svg><button type="button" class="home">World</button></div>
      <div class="track m13" role="slider" tabindex="0" aria-label="Month"></div></div>
      <p class="reach"><b></b><span></span></p><div class="race" role="group" aria-label="Regions and countries"></div><button type="button" class="more all" aria-haspopup="dialog">See all countries</button><p class="un">${GLOBE}<span>Regions follow the UN classification</span></p></div>`;

  function yearPhone(box, rows, o) {
    if (yearStop) yearStop();
    if (leave) { leave = null; listed(); }
    const { RP, sumAt, names } = o, K = RP.dates.length - 1, q = s => box.querySelector(s);
    const lerp = (a, t) => { const i = Math.floor(t); return i >= K ? a[K] : a[i] + (a[i + 1] - a[i]) * (t - i); };
    const most = rows[0].total, R = v => v > 0 ? 1.7 + 9.6 * Math.sqrt(v / most) : 0;
    const C = rows.map(r => { const g = document.getElementById('t-p-' + r.id); return { r, g, s: RP.countries[r.name] || null, reg: regionOf(r.name), xy: WORLD.pins[r.name], lamp: g && g.querySelector('.pv'), glow: g && g.querySelector('.glow') }; });
    const val = (c, t) => t >= K ? c.r.total : (c.s ? lerp(c.s, t) : 0) + c.r.ac * lerp(RP.audio, t) / RP.audio[K] + c.r.wc * lerp(RP.web, t) / RP.web[K];
    const lands = new Map([...box.querySelectorAll('.land.on')].map(p => [p.dataset.n, p]));

    // the map flies: the lights keep their size on the screen while the land grows under them
    const map = q('.map'), wrap = q('.mapwrap'); let vb = VIEWBOX.World.slice(), endFly = () => {};
    const look = b => { vb = b; const u = Math.max(b[2] / (wrap.clientWidth || 390), b[3] / (wrap.clientHeight || 210)), k = u * (1 + .55 * (1 - Math.min(1, b[2] / 800))); map.setAttribute('viewBox', b.map(x => x.toFixed(2)).join(' ')); map.style.setProperty('--line', (u * .55).toFixed(3)); C.forEach(c => { if (c.g) c.g.setAttribute('transform', `translate(${c.xy[0]} ${c.xy[1]}) scale(${k.toFixed(4)})`); }); };
    const fly = to => { endFly(); nameLights(map, [], vb, 13); const a = vb.slice(); endFly = run(850, (e, p) => { look(a.map((x, i) => x + (to[i] - x) * e)); if (p >= 1 && group !== 'World') nameLights(map, C.filter(c => c.reg === group && c.xy).sort((x, y) => (y === one) - (x === one) || y.r.total - x.r.total).map(c => ({ name: c.r.name, text: c.r.name, main: c === one, r: R(c.r.total) })), to, 13.5, W => [W - 122, 0, W, 54]); litNames(map, RP, now); }, soft); };

    // first the regions; a tap opens one and shows its countries, a second tap one country
    const ol = q('.race'), home = q('.home'), what = q('.what'), more = q('.more'), the = x => (/^(United|Netherlands|Philippines|Bahamas|Maldives|Gambia)/.test(x) ? 'the ' : '') + x;
    const item = (it, go) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'row out'; b.tabIndex = -1; b.innerHTML = `<span class="n">${esc(it.name)}${it.many ? `<small>${it.many}</small>` : ''}</span><span class="c"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.5l6.5 6.5L9 18.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="b"><i></i></span>`; b.addEventListener('click', () => { if (b.classList.contains('out')) return; go(); rise(); }); ol.appendChild(b); it.li = b; it.num = b.querySelector('.c'); it.bar = b.querySelector('i'); return it; };
    const regs = byRegion(RP).sort((a, b) => b.val(K) - a.val(K)).map(g => item(Object.assign(g, { many: howMany(names, g.name) }), () => { choose(g.name); fly(VIEWBOX[g.name]); })), lead = [];
    const room = g => { const k = C.filter(c => c.reg === g).length; return k <= 20 ? k : 12; };
    regs.forEach(g => C.filter(c => c.reg === g.name).sort((a, b) => b.r.total - a.r.total).slice(0, room(g.name)).forEach(c => lead.push(item({ c, name: c.r.name, reg: g.name, sure: !c.r.est, val: t => val(c, t) }, () => flyTo(c.r.id)))));
    const rest = document.createElement('div'); rest.className = 'rest'; rest.innerHTML = REMAINING; ol.after(rest);
    let group = 'World', one = null, shown = [];
    const rank = t => { const first = sorted < -1; if (first) ol.classList.add('set'); const L = (group === 'World' ? regs : lead.filter(x => x.reg === group)).map(x => [x.val(t), x]).sort((a, b) => b[0] - a[0]).map(x => x[1]); if (L.length !== shown.length || L.some(x => !shown.includes(x))) { shown.forEach(x => { x.li.classList.add('out'); x.li.tabIndex = -1; }); L.forEach((x, k) => x.li.style.setProperty('--y', k)); void ol.offsetWidth; L.forEach(x => { x.li.classList.remove('out'); x.li.tabIndex = 0; }); } shown = L; shown.forEach((x, k) => x.li.style.setProperty('--y', k)); if (first) { void ol.offsetWidth; ol.classList.remove('set'); } inOrder(ol, shown.map(x => x.li)); sorted = t; };
    const choose = (g, c) => {
      group = g; one = c || null; const reg = regs.find(x => x.name === g); box.classList.toggle('one', !!one); box.classList.toggle('undated', !!one && !one.s); box.classList.toggle('zoomed', !!reg); what.textContent = reg ? 'in ' + the(one ? one.r.name : g) : 'listeners and viewers';
      lands.forEach((p, nm) => p.classList.toggle('sel', !!one && nm === one.r.name)); C.forEach(x => { if (!x.g) return; x.g.classList.toggle('sel', x === one); x.g.classList.toggle('away', !!reg && x.reg !== g); });
      const here = reg ? names.filter(x => regionOf(x) === g) : names; q('.reach b').textContent = n(here.length); q('.reach span').textContent = 'countries reached' + (one && reg ? ' in ' + the(g) : ''); more.textContent = `See all ${n(here.length)} countries`; more.hidden = !!reg && here.length <= room(g); rest.hidden = !!reg; ol.style.setProperty('--n', reg ? lead.filter(x => x.reg === g).length : regs.length);
      heights(); if (now >= 0) { rank(now); draw(now); }
      if (!!leave !== !!reg) { leave = reg ? world : null; listed(); }
    };
    const world = () => { choose('World'); fly(VIEWBOX.World); };
    home.addEventListener('click', world);
    flyTo = id => {
      const c = C.find(x => x.r.id === id); if (!c || !c.xy) return;
      halt(); if (now < K) { draw(K); }
      let w = 150; const p = lands.get(c.r.name); if (p) { try { const b = p.getBBox(); w = Math.max(120, Math.min(430, Math.max(b.width, b.height * 1.6) * 1.7)); } catch (x) {} }
      const h = w * .56; choose(c.reg || 'World', c); fly([c.xy[0] - w / 2, c.xy[1] - h / 2, w, h]);
    };
    // a finger is wider than a light, so a tap takes the nearest one
    map.addEventListener('click', e => { const m = map.getScreenCTM(); if (!m) return; let best = group === 'World' ? 44 : 34, id = null; C.forEach(c => { if (!c.g || !c.g.classList.contains('in')) return; const x = m.a * c.xy[0] + m.e, y = m.d * c.xy[1] + m.f, d = Math.hypot(x - e.clientX, y - e.clientY); if (d < best && (group === 'World' || c.reg === group)) { best = d; id = c.r.id; } }); if (id === null) return; const g = C.find(c => c.r.id === id).reg; if (group === 'World' && g) { choose(g); fly(VIEWBOX[g]); } else flyTo(id); });

    // the months
    const days = RP.dates.map(T), ms = []; { const d = new Date(V.period_start + 'T00:00:00'); const first = d.getTime(); d.setDate(1); while (d.getTime() <= days[K]) { const a = d.getTime(), m = d.getMonth(), y = d.getFullYear(); d.setMonth(m + 1); ms.push({ a: Math.max(a, first), b: Math.min(d.getTime() - 36e5, days[K]), m, y }); } }
    const dayAt = t => { const i = Math.floor(t); return i >= K ? days[K] : days[i] + (days[i + 1] - days[i]) * (t - i); };
    const tAt = x => { if (x <= days[0]) return 0; if (x >= days[K]) return K; let i = 0; while (days[i + 1] < x) i++; return i + (x - days[i]) / (days[i + 1] - days[i]); };
    const posAt = t => { const x = dayAt(t); let i = ms.length - 1; while (i > 0 && ms[i].a > x) i--; return i + Math.max(0, Math.min(.9999, (x - ms[i].a) / (ms[i].b - ms[i].a))); };
    const ends = ms.map(m => tAt(m.b));
    const track = q('.track'), go = q('.go'), mo = q('.mo'), su = q('.su');
    track.innerHTML = ms.map(m => `<span class="mcol"><i><u></u></i><em aria-hidden="true">${MON[m.m][0]}</em></span>`).join('');
    track.setAttribute('aria-valuemin', 0); track.setAttribute('aria-valuemax', ms.length - 1);
    const cols = [...track.children], fills = cols.map(c => c.querySelector('u'));
    // each bar is what its month brought to the number above it: the world's, the region's or the country's
    const heights = () => { const g = group === 'World' ? null : regs.find(x => x.name === group), at = one ? t => val(one, t) : g ? t => g.val(t) : t => lerp(sumAt, t), v = ends.map(at), m = v.map((x, i) => Math.max(0, x - (i ? v[i - 1] : 0))), mx = Math.max(1e-9, ...m); cols.forEach((c, i) => c.firstElementChild.style.setProperty('--h', Math.max(.04, m[i] / mx).toFixed(3))); };

    let now = -1, whole = -1, month = -1, moving = false, raf = 0, sorted = -9, glide = () => {};
    function draw(t, live) {
      now = t; const end = t >= K, w = Math.min(K, Math.floor(t)); box.classList.toggle('ended', end);
      C.forEach(c => { if (!c.g) return; const v = end ? c.r.total : c.s ? lerp(c.s, t) : 0, r = R(v); c.lamp.setAttribute('r', r.toFixed(2)); c.glow.setAttribute('r', (r * 3.1 + (r ? 2 : 0)).toFixed(2)); c.g.classList.toggle('in', v > 0); });
      if (w !== whole) {
        lands.forEach((p, nm) => { const s = RP.countries[nm]; p.classList.toggle('lit', end || !!(s && s[w] > 0)); });
        if (live && w > 0) C.forEach(c => { if (!c.g || !c.s) return; const gain = c.s[w] - c.s[w - 1]; if (gain > 140 && gain > .04 * c.s[w]) { const e = el(c.g, 'circle', { cx: 0, cy: 0, r: R(c.s[w]).toFixed(1), class: 'wave' }); setTimeout(() => e.remove(), 1000); } });
        whole = w; litNames(map, RP, t);
      }
      const p = end ? ms.length : posAt(t), i = Math.min(ms.length - 1, Math.floor(p));
      if (i !== month) { month = i; cols.forEach((c, k) => c.classList.toggle('on', k === i)); fills.forEach((u, k) => { if (k !== i) u.style.transform = `scaleX(${k < i ? 1 : 0})`; }); track.setAttribute('aria-valuenow', i); }
      const day = end ? SPAN : upTo(moving ? RP.dates[w] : isoOf(dayAt(t))); if (mo.textContent !== day) mo.textContent = day;
      fills[i].style.transform = `scaleX(${(p - i).toFixed(3)})`;
      const all = end ? sumAt[K] : lerp(sumAt, t), here = one ? val(one, t) : group === 'World' ? all : regs.find(x => x.name === group).val(t);
      if (end && group !== 'World' && !(one && !one.r.est)) su.innerHTML = `<i>≈</i>${n(near(here))}`; else su.textContent = n(here);
      if (!moving) track.setAttribute('aria-valuetext', `${day}, ${n(here)}`);
      if (Math.abs(t - sorted) > .2 || end) rank(t);
      const vals = shown.map(x => x.val(t)), mx = Math.max(1, ...vals);
      shown.forEach((x, k) => { x.num.textContent = end && x.sure !== true ? about(vals[k]) : n(vals[k]); x.bar.style.transform = `scaleX(${(vals[k] / mx).toFixed(4)})`; }); if (group === 'World') { const left = Math.max(0, all - vals.reduce((a, x) => a + x, 0)); rest.querySelector('.c').textContent = end ? about(left) : n(left); }

    }
    const face = () => { go.innerHTML = moving ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 5.6v12.8L19 12z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>'; go.setAttribute('aria-label', moving ? 'Pause' : 'Play the year'); };
    const halt = () => { glide(); glide = () => {}; moving = false; cancelAnimationFrame(raf); face(); };
    const start = () => {
      halt(); let t = now >= K ? 0 : now, prev = 0; if (t === 0) { whole = -1; draw(0); }
      moving = true; face();
      const f = ts => { if (!moving || !box.isConnected) return; if (prev) t += Math.min(80, ts - prev) / 1000 * K / 12 * (.55 + .7 * Math.min(1, t / (K * .4))); prev = ts; if (t >= K) { draw(K); halt(); draw(K); return; } draw(t, true); raf = requestAnimationFrame(f); };
      raf = requestAnimationFrame(f);
    };
    const toMonth = i => { halt(); const a = now, b = i >= ms.length - 1 ? K : tAt(ms[i].b); glide = run(650, (e, p) => draw(p >= 1 ? b : a + (b - a) * e), soft); };
    go.addEventListener('click', () => { if (!moving) return start(); halt(); draw(now); });
    slideOn(track, ms.length, p => { halt(); const i = Math.floor(p), m = ms[i]; draw(p > ms.length - .4 ? K : tAt(m.a + (m.b - m.a) * (p - i))); }, p => toMonth(Math.floor(p)));
    track.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3, Home: -99, End: 99 }[e.key]; if (!k) return; e.preventDefault(); toMonth(Math.max(0, Math.min(ms.length - 1, month + k))); });

    more.addEventListener('click', () => openSheet($('#t-geo .twin'), group === 'World' ? 'Countries' : group, group === 'World' ? null : x => regionOf(x) === group));
    face(); choose('World'); look(VIEWBOX.World.slice()); yearStop = () => { halt(); endFly(); };
    draw(K);      // the total stands there at once; the year runs when somebody presses play
  }

  // the other tabs open on their number and its months; press a month and the number becomes that month
  function scenePhone(view, v, what, per, also, o) {
    const box = $(`.sc[data-view="${view}"]`), rows = o.months, mx = Math.max(1, ...rows.map(r => r.count)), peak = rows.findIndex(r => r.count === mx);
    box.innerHTML = `<div class="sp"><div class="say"><span class="per">${per}</span><span class="big">${v}</span><span class="what">${what}</span><button type="button" class="back">Total</button></div>
      <div class="mb" role="slider" tabindex="0" aria-label="${esc(o.label.replace('per day', 'per month'))}" aria-valuemin="0" aria-valuemax="${rows.length}" aria-valuenow="0" aria-valuetext="Total, ${v}" style="--c:${rows.length}">${rows.map((r, i) => `<span class="mcol" style="--i:${i}"><i style="--h:${(r.count / mx).toFixed(4)}">${r.part ? `<u style="height:${(r.part / r.count * 100).toFixed(1)}%"></u>` : ''}</i>${i === peak ? `<b class="${i < 2 ? 'l' : i > rows.length - 3 ? 'r' : ''}">${n(mx)}</b>` : ''}<em aria-hidden="true">${MON[+r.month.slice(5) - 1][0]}</em></span>`).join('')}</div>
      ${also.length ? `<div class="also">${also.map((a, i) => `<div class="a${i}"><b>${a[0]}</b><span>${a[1]}</span></div>`).join('')}</div>` : ''}</div>`;
    const mb = box.querySelector('.mb'), cols = [...mb.children], big = box.querySelector('.big'), pe = box.querySelector('.per'), wrap = box.querySelector('.sp'); let sel = -1;
    const set = i => {
      if (i === sel) return; sel = i; const r = rows[i]; wrap.classList.toggle('sel', !!r); cols.forEach((c, k) => c.classList.toggle('on', k === i));
      const note = r ? monthNote(r, o.from, o.to) : '';
      pe.textContent = r ? `${(note ? MON : MONTH)[+r.month.slice(5) - 1]} ${r.month.slice(0, 4)}${note ? ', ' + note : ''}` : per; big.textContent = r ? n(r.count) : v;
      mb.setAttribute('aria-valuenow', i + 1); mb.setAttribute('aria-valuetext', `${r ? pe.textContent : 'Total'}, ${big.textContent}`);
    };
    slideOn(mb, rows.length, p => set(Math.floor(p)), p => set(Math.floor(p) === sel ? -1 : Math.floor(p)));
    box.querySelector('.back').addEventListener('click', () => set(-1));
    mb.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -99, End: 99 }[e.key]; if (e.key === 'Escape') set(-1); if (!k) return; e.preventDefault(); set(Math.max(-1, Math.min(rows.length - 1, sel + k))); });
  }

  function renderAll() {
    const Wb = D.website, P = A.audience_page;
    const vt = V.total_views, at = A.total_plays_downloads, wt = Wb ? Wb.total_impressions : 0, all = vt + at + wt;
    const wPeriod = Wb ? `${dm(Wb.period_start)} to ${dm(Wb.period_end)}` : '';
    const reachedNames = [...new Set(V.geography.map(g => g.name).concat(A.geography_pct.map(g => g.name), Wb ? Wb.countries.map(g => g.name) : []))], reached = n(reachedNames.length);
    const kp = (cls, l, v, sub) => kpi(l, v, sub).replace('class="kpi"', 'class="kpi ' + cls + '"');
    $('#t-summary').innerHTML = `<div class="kpi hero"><svg class="climb" aria-hidden="true"></svg><p class="l">Total listeners and viewers</p><p class="v">${n(all)}</p></div><div class="kpi"><p class="l">Countries reached</p><p class="v">${reached}</p></div>` + kp('pv', 'YouTube views', n(vt), vPeriod) + kp('pa', 'Podcast plays and downloads', n(at), aPeriod) + (Wb ? kp('pw', 'Google Search impressions', n(wt), wPeriod) : '');

    // the total as it grew, week by week: a line behind the big number, and the clock of the map
    const RP = D.replay, lastK = RP ? RP.dates.length - 1 : 0, sumAt = RP ? RP.dates.map((d, k) => RP.video[k] + (k === lastK ? at : RP.audio[k]) + (k === lastK ? wt : RP.web[k])) : null;
    const climb = $('#t-summary .climb');
    if (sumAt && climb) {
      const hb = climb.parentNode.getBoundingClientRect(), w = Math.round(hb.width) || 300, h = Math.round(hb.height) || 130; climb.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const xx = k => k / lastK * (w - 12), yy = v => h - 5 - v / all * h * (PHONE() ? .5 : .44), line = `M0,${h - 5}` + sumAt.map((v, k) => `L${xx(k).toFixed(1)},${yy(v).toFixed(1)}`).join('');
      climb.innerHTML = `<defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8B82C" stop-opacity=".30"/><stop offset="1" stop-color="#E8B82C" stop-opacity="0"/></linearGradient><clipPath id="cc"><rect x="0" y="0" width="${w}" height="${h}"/></clipPath></defs><g clip-path="url(#cc)"><path d="${line}L${xx(lastK)},${h}L0,${h}Z" fill="url(#cg)"/><path d="${line}" fill="none" stroke="#E8B82C" stroke-width="1.6" stroke-opacity=".8" stroke-linejoin="round"/></g><circle r="3.4" fill="#E8B82C"/>`;
      const cr = climb.querySelector('clipPath rect'), dot = climb.querySelector('circle');
      const goTo = e => { const k = e * lastK, a = Math.floor(k), b = Math.min(lastK, a + 1), v = sumAt[a] + (sumAt[b] - sumAt[a]) * (k - a); cr.setAttribute('width', xx(k) + 1); dot.setAttribute('cx', xx(k)); dot.setAttribute('cy', yy(v)); };
      const pl = () => run(2200, goTo, soft); pl.ready = () => goTo(0); onPlay(climb, () => goTo(1), pl);
    }

    // reach: a donut of the three totals, true to scale
    const parts = [{ k: 'pv', name: 'Video', v: vt, c: 'var(--cobalt)' }, { k: 'pa', name: 'Audio', v: at, c: 'var(--crimson)' }].concat(Wb ? [{ k: 'pw', name: 'Website', v: wt, c: 'var(--forest)' }] : []);
    const host = $('#t-share'); host.innerHTML = '';
    const S = 220, cx = S / 2, cy = S / 2, r = 84, sw = 26, C = 2 * Math.PI * r;
    const svg = el(document.createDocumentFragment(), 'svg', { viewBox: `0 0 ${S} ${S}`, class: 'donut', role: 'img', 'aria-label': 'All counts by platform' });
    // the ring draws itself; the two thin slices stand out of it, so they can be seen at their true size
    let off = 0;
    const arcs = parts.map(p => { const thin = p.v / all < .02, len = p.v / all * C, c = el(svg, 'circle', { cx, cy, r, fill: 'none', stroke: p.c, 'stroke-width': thin ? sw + 14 : sw, transform: `rotate(-90 ${cx} ${cy})` }), a = { c, len, off }; off += len; return a; });
    el(svg, 'text', { x: cx, y: cy + 11, 'text-anchor': 'middle', class: 'donut-v' }, n(all));
    const turn = e => { arcs.forEach(a => { const l = Math.max(0, Math.min(a.len, e * C - a.off)); a.c.setAttribute('stroke-dasharray', `${l.toFixed(3)} ${(C - l + 1).toFixed(3)}`); a.c.setAttribute('stroke-dashoffset', (-a.off).toFixed(3)); a.c.style.opacity = l > 0 ? 1 : 0; }); };
    let stopRing = () => {}; const ring = () => { stopRing(); stopRing = run(1700, turn); }; ring.ready = () => turn(0);
    host.appendChild(svg); onPlay(host, () => turn(1), ring);
    host.insertAdjacentHTML('beforeend', `<ul class="list leg">${parts.map((p, i) => `<li style="--i:${i}"><i style="background:${p.c}"></i><span class="n">${p.name}</span><span class="c">${n(p.v)}</span><span class="v">${pc(p.v / all * 100)}</span></li>`).join('')}</ul>`);
    if (PHONE()) { const leg = host.querySelector('.leg'); leg.setAttribute('role', 'group'); [...leg.children].forEach((li, i) => { const v = ['video', 'audio', 'website'][i]; li.setAttribute('role', 'button'); li.tabIndex = 0; li.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.5l6.5 6.5L9 18.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'); const open = () => document.querySelector(`.tab[data-view="${v}"]`).click(); li.addEventListener('click', open); li.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }); }); }
    table($('#t-share-card'), 'Total by platform', ['Platform', 'Count', 'Share %'], parts.map(p => [p.name, p.v, (p.v / all * 100).toFixed(2)]));

    // gender: video share of views beside audio share of Spotify listeners
    const male = V.age_gender.reduce((a, b) => a + b.male_pct, 0), female = V.age_gender.reduce((a, b) => a + b.female_pct, 0);
    const ag = k => (P.gender.find(g => g.label === k) || { pct: null }).pct;
    const grows = [{ label: 'Male', v: male, a: ag('Male') }, { label: 'Female', v: female, a: ag('Female') }].concat(P.gender.filter(g => !['Male', 'Female'].includes(g.label) && g.pct > 0).map(g => ({ label: g.label, v: null, a: g.pct })));
    const bar = (k, v) => v === null ? '<span class="t none"></span>' : `<span class="t"><span class="f ${k}${v > 0 ? ' nz' : ''}" style="--w:${Math.min(100, v).toFixed(2)}%"></span></span>`;
    const seg = (k, v, l, i) => `<i class="${k}" style="--w:${v.toFixed(2)};--i:${i}"><b>${pc(v)}</b><em>${l}</em></i>`, xs = P.gender.filter(g => !['Male', 'Female'].includes(g.label) && g.pct > 0);
    $('#t-gender').innerHTML = `<div class="split"><div class="pv"><span class="who">Video</span><div class="bar">${seg('m', male, 'Male', 0)}${seg('f', female, 'Female', 1)}</div></div><div class="pa"><span class="who">Audio</span><div class="bar">${seg('m', ag('Male'), 'Male', 1)}${seg('f', ag('Female') - 1, 'Female', 2).replace(pc(ag('Female') - 1), pc(ag('Female')))}${xs.length ? `<i class="x" title="${xs.map(g => esc(g.label) + ' ' + pc(g.pct)).join(', ')}"></i>` : ''}</div></div></div>`;
    table($('#t-gender-card'), 'Gender by platform', ['Group', 'Video share of views %', 'Audio share of Spotify listeners %'], grows.map(g => [g.label, g.v === null ? '' : g.v.toFixed(2), g.a === null ? '' : g.a.toFixed(2)]));

    // age: Spotify's bands spread evenly by year onto YouTube's bands, and a total for each band
    const span = band => { const lo = parseInt(band, 10); const hi = band.includes('+') ? 120 : parseInt(band.split(' to ')[1], 10); return [lo, hi]; };
    const SPOT = { '0 to 17': [13, 17], '18 to 22': [18, 22], '23 to 27': [23, 27], '28 to 34': [28, 34], '35 to 44': [35, 44], '45 to 59': [45, 59], '60+': [60, 74] };
    const bands = V.age_gender.map(b => ({ band: b.band, lo: span(b.band)[0], hi: span(b.band)[1], v: b.male_pct + b.female_pct, a: 0 }));
    P.age.forEach(b => { const sp = SPOT[b.band]; if (!sp) return; const yrs = sp[1] - sp[0] + 1; for (let y = sp[0]; y <= sp[1]; y++) { const t = bands.find(x => y >= x.lo && y <= x.hi); if (t) t.a += b.pct / yrs; } });
    bands.forEach(b => { b.total = Math.round(b.v / 100 * vt) + Math.round(b.a / 100 * A.spotify_plays); });
    const tmax = Math.max(...bands.map(b => b.total));
    $('#t-age').innerHTML = `<div class="ages">${bands.map((b, i) => `<div class="${b.total === tmax ? 'peak' : ''}" style="--i:${i}"><div class="tower"><b>${about(b.total)}</b><i style="--h:${(b.total / tmax).toFixed(4)}"></i></div><div class="band">${esc(b.band)}</div><div class="pair"><small><u class="pv">Video</u>${pc(b.v)}</small><small><u class="pa">Audio</u>≈ ${pc(b.a)}</small></div></div>`).join('')}</div>`;
    table($('#t-age-card'), 'Age by platform', ['Band', 'Total, estimate', 'Video share of views %', 'Audio share of Spotify listeners recast onto YouTube bands %'], bands.map(b => [b.band, b.total, b.v.toFixed(2), b.a.toFixed(2)]));

    // countries: one row per country, three shares on one shared scale
    const m = new Map(); const put = (name, k, v) => { if (!m.has(name)) m.set(name, { name, v: null, a: null, w: null }); m.get(name)[k] = v; };
    V.geography.forEach(g => { put(g.name, 'v', g.views / vt * 100); put(g.name, 'est', g.est); });
    A.geography_pct.forEach(g => put(g.name, 'a', g.pct));
    if (Wb) Wb.countries.forEach(g => { put(g.name, 'w', g.impressions / wt * 100); m.get(g.name).wc = g.impressions; });
    const top = r => Math.max(r.v ?? -1, r.a ?? -1);
    const rows = [...m.values()].map(r => { const vc = r.v === null ? 0 : Math.round(r.v / 100 * vt), ac = r.a === null ? 0 : Math.max(1, Math.round(r.a / 100 * at)), wc = r.wc || 0; return { ...r, vc, ac, wc, total: vc + ac + wc }; })
      .sort((x, y) => y.total - x.total || x.name.localeCompare(y.name));
    rows.forEach((r, i) => { r.id = i; });
    const scale = Math.max(...rows.flatMap(r => [r.v, r.a]).filter(x => x !== null));
    const half = Math.ceil(rows.length / 2);
    const row = (r, i) => `<li id="t-c-${r.id}" data-pin="${r.id}" style="--i:${Math.min(i, 12)}"><span class="rk">${r.id + 1}</span><span class="n">${esc(r.name)}</span><span class="c">${r.est ? about(r.total) : n(r.total)}</span><span class="v pv">${r.v === null ? '' : pc(r.v)}</span><span class="v pa">${r.a === null ? '' : pc(r.a)}</span><span class="v pw">${r.w === null ? '' : pc(r.w)}</span></li>`;
    const block = body => `<ul class="list tri num"><li class="heads"><span></span><span class="pt">Total</span><span class="pv">Video</span><span class="pa">Audio</span><span class="pw">Website</span></li>${body}</ul>`;
    const groups = Object.keys(UN).concat('').map(g => ({ g: g || 'Other countries', rs: rows.filter(r => regionOf(r.name) === g) })).filter(x => x.rs.length).map(x => ({ ...x, sum: x.rs.reduce((a, r) => a + r.total, 0) })).sort((a, b) => b.sum - a.sum), sides = [[], []], tall = [0, 0];
    groups.forEach(x => { const k = tall[0] <= tall[1] ? 0 : 1; sides[k].push(x); tall[k] += x.rs.length + 2; });
    const un = `<li class="un">${GLOBE}<span><b>Countries are grouped by region, following the United Nations classification.</b><small>UN Statistics Division, standard M49</small></span></li>`, short = tall[0] < tall[1] ? 0 : 1;
    const side = (l, k) => { let i = 0; return block(l.map(x => `<li class="grp"><span class="n">${x.g}</span><span class="c">${about(x.sum)}</span></li>${x.rs.map(r => row(r, i++)).join('')}`).join('') + (k === short ? un : '')); };
    // the map: a globe outline and graticule as the ground, land in the Equal Earth projection, one pin per country
    let map = '';
    if (WORLD) {
      const R = v => v === null ? 0 : 2.4 + 13 * Math.sqrt(v / scale);
      const pins = rows.filter(r => WORLD.pins[r.name] && (r.v !== null || r.a !== null)).map(r => { const [x, y] = WORLD.pins[r.name]; const t = esc(r.name) + ' · ' + (r.est ? about(r.total) : n(r.total)) + (r.v !== null ? ' · Video ' + pc(r.v) : '') + (r.a !== null ? ' · Audio ' + pc(r.a) : '');
        return `<g class="pin" id="t-p-${r.id}" data-row="${r.id}" tabindex="-1" role="button" aria-label="${t}" transform="translate(${x} ${y})"><title>${t}</title>${r.v !== null ? `<circle class="glow" r="${(R(r.v) * 3.4).toFixed(1)}"/><circle class="pv" r="${(R(r.v) * .62).toFixed(1)}"/>` : ''}${r.a !== null ? `<circle class="halo" r="${R(r.a).toFixed(1)}"/><circle class="pa" r="${R(r.a).toFixed(1)}"/>` : ''}<circle class="core" r="1.6"/></g>`; });
      map = `<div class="mapwrap"><svg class="map" viewBox="0 0 ${WORLD.w} ${WORLD.h}" role="group" aria-label="World map with a pin for every country that watches or listens; a pin opens its row in the list"><defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF7" stop-opacity=".9"/><stop offset="1" stop-color="#EEF0FA" stop-opacity=".95"/></linearGradient><linearGradient id="landg" gradientUnits="userSpaceOnUse" x1="120" y1="0" x2="${WORLD.w - 60}" y2="${WORLD.h}"><stop offset="0" stop-color="#7C5AA0"/><stop offset=".5" stop-color="#9A5A93"/><stop offset="1" stop-color="#C2607A"/></linearGradient><radialGradient id="lamp"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".85"/><stop offset=".28" stop-color="#F2C14A" stop-opacity=".38"/><stop offset="1" stop-color="#EDBE3A" stop-opacity="0"/></radialGradient></defs><path class="sea" d="${WORLD.frame}" fill="url(#sea)"/><path class="grat" d="${WORLD.grat}"/><path class="land off" d="${WORLD.land}"/>${Object.entries(WORLD.lands || {}).map(([nm, d]) => `<path class="land on" data-n="${esc(nm)}" d="${d}"/>`).join('')}<g class="waves"></g>${pins.join('')}</svg></div>
      <div class="maplegend"><span><i class="dot"></i>Video</span><span><i class="ring"></i>Audio</span></div>`;
    }
    if (PHONE() && RP && WORLD) $('.sc[data-view="all"]').innerHTML = phoneYear(rows); else $('.sc[data-view="all"]').innerHTML = `<div class="year"><div class="open stage"><div class="say"><div class="clock"><span class="mo"></span><span class="su"></span><span class="what">listeners and viewers</span></div><ol class="race" aria-hidden="true"></ol></div>${map.replace('<div class="maplegend">', '</div><div class="time"><button type="button" class="go"></button><div class="track" role="slider" tabindex="0" aria-label="Week"></div></div><div class="maplegend">')}</div>`; map = '';
    $('#t-geo').innerHTML = `${map}${PHONE() ? '' : '<div class="find"><input type="search" placeholder="Find a country" aria-label="Find a country" autocomplete="off" spellcheck="false"></div><p class="none" role="status" hidden>No match</p>'}<div class="twin">${PHONE() ? block(rows.slice(0, half).map(row).join('')) + block(rows.slice(half).map(row).join('')) : side(sides[0], 0) + side(sides[1], 1)}</div>`;
    const find = $('#t-geo .find input');
    if (find) {
      find.addEventListener('input', () => { sought = find.value; const w = plain(find.value.trim()), twin = $('#t-geo .twin'); let any = 0; if (!twin.style.minHeight) twin.style.minHeight = Math.min(twin.offsetHeight, 680) + 'px'; $('#t-geo').querySelectorAll('.twin ul').forEach(ul => { let head = null, k = 0; const end = () => { if (head) head.hidden = !k; }; [...ul.children].forEach(li => { if (li.classList.contains('grp')) { end(); head = li; k = 0; } else if (li.dataset.pin) { const on = finds(li.querySelector('.n').textContent, w); li.hidden = !on; k += on; any += on; } }); end(); ul.hidden = !ul.querySelector('li[data-pin]:not([hidden])'); }); twin.classList.toggle('found', !!w); $('#t-geo p.none').hidden = any > 0; });
      find.addEventListener('keydown', e => { if (e.key === 'Escape') { find.value = ''; find.dispatchEvent(new Event('input')); } if (e.key === 'Enter') { const li = $('#t-geo li[data-pin]:not([hidden])'); if (li && find.value.trim()) li.click(); } });
      if (sought) { find.value = sought; find.dispatchEvent(new Event('input')); }      // the page was drawn again in another width
    }
    // on a phone the strip opens on the Americas to India span, the two leading countries both in view
    fold($('#t-geo .twin'), 10);
    if (PHONE()) $('#t-geo').querySelectorAll('li[data-pin]').forEach(li => { li.setAttribute('role', 'button'); li.tabIndex = 0; });
    const mw = $('#scene .mapwrap'); if (mw && matchMedia('(max-width: 640px)').matches) mw.scrollLeft = Math.round(mw.scrollWidth * 0.215);
    if (RP && WORLD) (PHONE() ? yearPhone : year)($('#scene .year'), rows, { R: v => 2.4 + 13 * Math.sqrt(v / scale), vt, sumAt, RP, names: reachedNames });
    else if ($('#scene .su')) { $('#scene .mo').textContent = SPAN; $('#scene .su').textContent = sumAt ? n(sumAt[lastK]) : ''; }      // without the map the number still stands there
    const card = $('#t-geo-card');
    if (!card.dataset.wired) {
      card.dataset.wired = '1';
      const go = id => { const li = document.getElementById('t-c-' + id), box = card.querySelector('.find input'); if (!li) return; if (li.hidden && box) { box.value = ''; box.dispatchEvent(new Event('input')); } const tr = li.closest('.trunc'); if (tr && !tr.classList.contains('open')) { tr.classList.add('open'); const mb = tr.nextElementSibling; if (mb && mb.classList.contains('more')) { mb.setAttribute('aria-expanded', 'true'); mb.setAttribute('aria-label', 'Show fewer rows'); } } card.querySelectorAll('li.hit').forEach(x => x.classList.remove('hit')); li.classList.add('hit'); [...li.children].forEach(x => { x.style.animation = 'none'; }); if (EMBEDDED) { const r = li.getBoundingClientRect(); parent.postMessage({ type: 'sd-audience-scroll', top: r.top + scrollY, height: r.height }, '*'); } else scrollPage(Math.max(0, li.getBoundingClientRect().top + scrollY - Math.max(0, (innerHeight - li.getBoundingClientRect().height) / 2))); clearTimeout(li._t); li._t = setTimeout(() => li.classList.remove('hit'), 2800); };
      const both = (t, f) => [card, $('#scene')].forEach(h => h.addEventListener(t, f));
      both('click', e => { if (PHONE()) return; const p = e.target.closest('.pin'), l = p ? null : e.target.closest('.land.on'), r = l && rows.find(r => r.name === l.dataset.n); if (p) go(p.dataset.row); else if (r) go(r.id); });      // the light or its country
      both('keydown', e => { const p = e.target.closest('.pin'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(p.dataset.row); } });
      const pinOf = e => { const li = e.target.closest('li[data-pin]'); return li ? document.getElementById('t-p-' + li.dataset.pin) : null; };
      card.addEventListener('mouseover', e => { const g = pinOf(e); if (g) g.classList.add('on'); });
      card.addEventListener('mouseout', e => { const g = pinOf(e); if (g) g.classList.remove('on'); });
    }
    table($('#t-geo-card'), 'Countries by platform', ['Country', 'Total', 'Video views', 'Audio plays and downloads', 'Google Search impressions', 'Video share of views %', 'Audio share of plays and downloads %'], rows.map(r => [r.name, r.total, r.vc, r.ac, r.wc, r.v === null ? '' : r.v.toFixed(2), r.a === null ? '' : r.a.toFixed(2)]));
  }

  $('#brand-sub').innerHTML = `<span class="cap">updated ${dm(D.sources[0].exported_at).replace(/ (\w{3}) /, (m, x) => ' ' + MONTH[MON.indexOf(x)] + ' ')}</span><span class="lg"> · every quarter</span>`;

  // one mark under the tabs, and it slides
  const ink = document.createElement('i'); ink.className = 'ink'; $('.tabs').appendChild(ink);
  const slide = () => { const t = $('.tab[aria-selected="true"]'); if (t) { ink.style.left = t.offsetLeft + 'px'; ink.style.width = t.offsetWidth + 'px'; } };
  addEventListener('resize', slide); if (document.fonts) document.fonts.ready.then(slide);
  const ORDER = ['all', 'video', 'audio', 'website'];
  const rendered = {};
  const RENDER = { all: renderAll, video: renderVideo, audio: renderAudio, website: renderWebsite };
  const viewOf = hash => ['video', 'audio', 'website'].includes(hash.slice(1)) ? hash.slice(1) : 'all';
  function show(view) {
    document.querySelectorAll('.tab').forEach(t => { const on = t.dataset.view === view; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === view));
    document.querySelectorAll('.sc').forEach(p => p.classList.toggle('active', p.dataset.view === view));
    document.body.style.setProperty('--from', ORDER.indexOf(view) >= ORDER.indexOf(document.body.dataset.view || 'all') ? 1 : -1);
    document.body.dataset.view = view; slide();
    const panel = document.getElementById(view);
    if (!rendered[view]) { RENDER[view](); rendered[view] = true; } else document.querySelectorAll(`#${view} .card.play, #${view} .kpi.play, .sc[data-view="${view}"].play`).forEach(c => (plays.get(c) || []).forEach(f => f()));
    if (seen) document.querySelectorAll(`#${view} .card:not(.play), #${view} .kpi:not(.play), .sc[data-view="${view}"]:not(.play)`).forEach(c => seen.observe(c));
    if (location.hash !== '#' + view) history.replaceState(null, '', '#' + view);
    if (window.parent !== window) { parent.postMessage({ type: 'sd-audience-view', view }, '*'); if (leave) listed(); }
  }
  // the old view goes softly before the new one comes
  let turn = 0;
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
    const next = () => { if (PHONE()) window.scrollTo({ top: 0, behavior: 'instant' }); show(t.dataset.view); }; clearTimeout(turn);
    if (still || t.dataset.view === document.body.dataset.view || !document.body.animate) return next();
    const gone = [...document.querySelectorAll('.panel.active, .sc.active')].map(x => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: 'forwards' }));
    turn = setTimeout(() => { next(); gone.forEach(a => a.cancel()); }, 130);
  }));
  $('.tabs').addEventListener('keydown', e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; const tabs = [...document.querySelectorAll('.tab:not([hidden])')]; const i = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'); const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].dataset.view; show(next); document.querySelector(`.tab[data-view="${next}"]`).focus(); e.preventDefault(); });
  addEventListener('hashchange', () => show(viewOf(location.hash)));
  let rt, lastW = innerWidth; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth === lastW && !window.dressed) return; window.dressed = false; lastW = innerWidth; for (const v in rendered) { const p = document.getElementById(v); p.classList.add('settled'); if (p.classList.contains('active')) RENDER[v](); else rendered[v] = false; } }, 150); });
  // on paper: from a wide window all four parts; from a phone the part that is open, as it stands there, in its whole length (an open region stays open)
  const narrow = m => { const l = $('link[href*="phone.css"]'); if (l) l.media = m; };          // a sheet is wider than a phone
  addEventListener('beforeprint', () => { still = true; const phone = $('.ph') || PHONE(), p = $('.panel.active');
    if (phone && p) { document.documentElement.classList.add('paper'); narrow('all'); p.classList.add('settled'); p.querySelectorAll('.card, .kpi').forEach(c => { c.classList.add('play'); (plays.get(c) || []).forEach(f => f()); }); return; }
    document.querySelectorAll('.panel').forEach(p => p.classList.add('active')); for (const v in RENDER) { RENDER[v](); rendered[v] = true; } });
  addEventListener('afterprint', () => { document.documentElement.classList.remove('paper'); narrow('(max-width: 640px)'); still = CALM.matches; show(viewOf(location.hash)); });
  if (!D.website) document.querySelector('.tab[data-view="website"]').hidden = true;
  document.documentElement.classList.toggle('motion', !still && !!seen);
  document.querySelectorAll('.bg .stroke path, .swash path').forEach(p => p.setAttribute('pathLength', 1));
  show(window.wish || viewOf(location.hash)); window.ready = true;
  // on a phone the page comes back to where one was reading, before it is seen, and once more when the lettering has given it its final length
  { const y = +new URLSearchParams(location.search).get('y'); if (y > 0 && !EMBEDDED && !window.wish) { let own = false; const back = () => { if (!own) window.scrollTo({ top: y, behavior: 'instant' }); }; back(); requestAnimationFrame(back); if (document.fonts) document.fonts.ready.then(back); ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, () => { own = true; }, { passive: true })); } }
  // an embedded frame reports its height to the host; the report goes out before any position reply, so the host can scroll within the full height
  const report = () => { if (EMBEDDED) parent.postMessage({ type: 'sd-audience-height', height: Math.ceil(document.body.getBoundingClientRect().height) }, '*'); };
  // once the visitor has picked a tab or scrolled, a late where-request from the host is ignored rather than moving the page under them
  let userNav = false; document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => { userNav = true; }));
  ['wheel', 'touchstart', 'keydown'].forEach(t => addEventListener(t, () => { userNav = true; }, { passive: true }));
  if (window.parent !== window) {
    // on a phone the page around it cannot know how long this one is: it needs the length for paper
    if (!EMBEDDED && window.ResizeObserver) new ResizeObserver(() => parent.postMessage({ type: 'sd-audience-long', height: document.documentElement.scrollHeight - $('.tabs').offsetHeight }, '*')).observe(document.body);
    // the host may ask where a part of the page sits: an embedded frame replies with the position, a standalone frame scrolls itself
    onWhere = e => {
      if (!e.data || e.data.type !== 'sd-audience-where') return;
      if (e.origin !== 'https://thesectordebrief.com' && !/^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(e.origin)) return;
      const own = /^[a-z]-[a-z]+-card$/.test(e.data.what), target = own ? '#' + e.data.what : { map: '#scene' }[e.data.what]; if (!target || userNav) return;
      if (!own && !document.getElementById('all').classList.contains('active')) show('all');
      let el = document.querySelector(target); if (own && el && !el.getClientRects().length) el = document.querySelector('.sc.active .reach') || el;      // the narrow page shows the regions under the map instead of the table
      if (!el) return;
      if (EMBEDDED) { report(); parent.postMessage({ type: 'sd-audience-pos', what: e.data.what, top: el.getBoundingClientRect().top + scrollY }, e.origin); }
      else { const y = Math.max(0, el.getBoundingClientRect().top + scrollY - 12); if (e.data.now) window.scrollTo({ top: y, behavior: 'instant' }); else scrollPage(y); }
    };
    if (pendingWhere) { const e = pendingWhere; pendingWhere = null; onWhere(e); }
    // which part stands on the screen: kept by the page around it when a phone is turned or unfolded
    const tell = y => { let what = '', best = -1e9; document.querySelectorAll('.panel.active .card[id]').forEach(c => { const r = c.getBoundingClientRect(); if (r.height && r.top <= y && r.top > best) { best = r.top; what = c.id; } });
      const land = !what && PHONE() && document.querySelector('.sc.active .reach'); if (land && land.getBoundingClientRect().top <= y) what = 't-geo-card';      // the regions under the map stand for the table of countries on a wide page
      parent.postMessage({ type: 'sd-audience-at', what, y: EMBEDDED ? 0 : Math.round(scrollY) }, '*'); };
    if (EMBEDDED) addEventListener('message', e => { if (e.source === parent && e.data && e.data.type === 'sd-audience-what' && Number.isFinite(e.data.y)) tell(e.data.y); });
    else { let st = 0; addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => tell(innerHeight * .4), 160); }, { passive: true }); }
  }
  if (EMBEDDED) {
    document.documentElement.classList.add('embedded');
    new ResizeObserver(report).observe(document.body);
    addEventListener('load', report);
    document.fonts && document.fonts.ready.then(report);
    report();
  }
})();
