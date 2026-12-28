// The six Crown Race trophies, biggest first. Original shapes on a 48 x 48 grid; f = filled, l = outlined.
const TROPHIES = [
  { c: '#e0b030', s: 1, f: 'M13 5H35V17C35 27 30 32 24 32C18 32 13 27 13 17ZM21 31H27L29 39H19ZM12 39H36V46H12Z', l: 'M13 9H5C5 20 10 24 16 25M35 9H43C43 20 38 24 32 25' },
  { c: '#a9b6bf', s: .92, f: 'M15 5H33L31 22C30 28 27 31 24 31C21 31 18 28 17 22ZM22 30H26L28 40H20ZM14 40H34V46H14Z', l: 'M15 8C6 8 8 20 18 21M33 8C42 8 40 20 30 21' },
  { c: '#cf8a4a', s: .86, f: 'M13 7H35C35 22 31 29 24 29C17 29 13 22 13 7ZM22 28H26V41H22ZM13 46C13 39 35 39 35 46Z', l: '' },
  { c: '#3f7fd0', s: .8, f: 'M24 4A17 17 0 1 0 24.01 4ZM13 46L20 36H28L35 46Z', l: '', ring: 1 },
  { c: '#e0702a', s: .76, f: 'M8 14H40C40 28 34 34 24 34C14 34 8 28 8 14ZM19 33H29L33 45H15Z', l: 'M8 18H3V25H11M40 18H45V25H37' },
  { c: '#3a9d63', s: .7, f: 'M8 20H40C40 31 33 37 24 37C15 37 8 31 8 20ZM17 37H31V44H17Z', l: '' }];
// The same trophy for the web page
const trophyIcon = (i, px) => { const t = TROPHIES[i], z = Math.round(px * t.s); return `<svg class="tro" width="${z}" height="${z}" viewBox="0 0 48 48" aria-hidden="true"><path d="${t.f}" fill="${t.c}"/>${t.l ? `<path d="${t.l}" fill="none" stroke="${t.c}" stroke-width="3"/>` : ''}${t.ring ? '<circle cx="24" cy="21" r="10" fill="none" stroke="#fff" stroke-width="2.5"/>' : ''}</svg>`; };

// Updates tab: draws each announcement as a picture and as WhatsApp text.
// Everything is worked out as it stood after the gameweek picked, so old updates can be made again.
function startUpdates(L) {
  const $ = i => document.getElementById(i), N = n => '₦' + Math.round(n).toLocaleString('en-GB');
  const cv = $('card'), x = cv.getContext('2d'), W = 1080, P = 56;
  const C1 = { deep: '#0f5c49', gold: '#e0b030', ink: '#12231d', dim: '#5b6b65', line: '#dbe4e0', pale: '#f3f7f5' };
  // Each update has its own theme: dark and strong header, wave, page background, row stripe
  const T = (dark, strong, wave, bg, stripe) => ({ dark, strong, wave, bg, stripe });
  const GREEN = T('#063d1f', '#0c6035', '#dcae3c', '#fdfcf2', '#edf3e1');
  const COL = { table: GREEN, money: GREEN, glory: T('#742703', '#b8480a', '#f2b65c', '#fff8f1', '#fde9d8'), war: T('#04204f', '#0d4096', '#4da3f0', '#f3f8fe', '#deebfb'),
    month: T('#2c1060', '#5b2aa3', '#b899e6', '#f9f5fe', '#ebe1fa'), stats: T('#4f0420', '#8c1240', '#dca03a', '#fef8f1', '#fae7da'), awards: T('#043c44', '#0b6b7d', '#5cc0cb', '#f2fafb', '#dcf0f4') };
  const MEDAL = ['#e0b030', '#cdd5da', '#dc9f63'];
  let A = COL.glory.strong, TH = COL.glory;
  const kinds = [['glory', 'Gameweek winners'], ['war', 'Head-to-head results'], ['month', 'Monthly winners'], ['table', 'Overall table'], ['money', 'Season winnings'], ['awards', 'Special awards'], ['stats', 'Captains, chips and ownership']];
  const M = L.managers, CHIP = { W: 'Wildcard', F: 'Free Hit', B: 'Bench Boost', T: 'Triple Captain' };
  let blob = null, words = '', file = '';

  // Small drawing helpers
  const font = (size, weight = 400) => { x.font = `${weight} ${size}px Archivo, Arial, sans-serif`; };
  const put = (s, px, py, { a = 'left', c = C1.ink, z = 28, w = 400, max } = {}) => {
    font(z, w); x.fillStyle = c; x.textAlign = a; s = String(s);
    // Long names get slightly smaller letters before they are cut
    while (max && z > 17 && x.measureText(s).width > max) font(--z, w);
    if (max && x.measureText(s).width > max) { while (s && x.measureText(s + '…').width > max) s = s.slice(0, -1); s += '…'; }
    x.fillText(s, px, py);
  };
  const box = (px, py, w, h, c, r = 0) => { x.fillStyle = c; x.beginPath(); x.roundRect(px, py, w, h, r); x.fill(); };
  const disc = (n, px, py, r) => { x.fillStyle = MEDAL[n - 1] || A; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); put(n, px, py + r * .36, { a: 'center', z: r * 1.05, w: 800, c: n < 4 ? '#1b1a10' : '#fff' }); };
  const stripe = (i, t, h) => { if (i % 2 === 0) box(P - 16, t, W - 2 * P + 32, h, TH.stripe, 6); };
  const trophy = (i, cx, base, px, c) => { const q = TROPHIES[i], k = px * (c ? 1 : q.s) / 48; x.save(); x.translate(cx - 24 * k, base - 46 * k); x.scale(k, k); x.fillStyle = x.strokeStyle = c || q.c; x.lineWidth = 3; x.fill(new Path2D(q.f)); if (q.l) x.stroke(new Path2D(q.l)); if (q.ring) { x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.arc(24, 21, 10, 0, 7); x.stroke(); } x.restore(); };
  // The curved edge used at the top and bottom of every image
  const wave = (y, up, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(W * .3, y + 46, W * .55, y - 34, W, y + 6); x.lineTo(W, up); x.lineTo(0, up); x.fill(); };

  // Each builder returns { title, sub, h, body(y), text } for the picked gameweek g
  const make = {
    glory(C, g) {
      const w = C.weeks[g], r = L.gws[g].r;
      return { title: 'Gameweek Glory', sub: `Gameweek ${w.id} winners, gross points`, h: w.glory.length * 134,
        body: y => w.glory.forEach((q, i) => {
          const t = y + i * 134; box(P, t, W - 2 * P, 118, i ? '#fff' : '#fbf1d2', 10);
          disc(i + 1, P + 48, t + 59, 32);
          put(M[q.m].name, P + 96, t + 48, { z: 34, w: 600, max: 560 });
          put(M[q.m].team, P + 96, t + 80, { z: 24, c: C1.dim, max: 560 });
          if (q.why) put('Tie-break: ' + q.why, P + 96, t + 107, { z: 20, c: A, max: 640 });
          put(r[q.m][0], W - P - 230, t + 72, { a: 'right', z: 38, w: 800 });
          put(N(q.prize), W - P - 28, t + 72, { a: 'right', z: 34, w: 600, c: A });
        }),
        text: w.glory.map((q, i) => `${i + 1}. ${M[q.m].name} (${M[q.m].team}): ${r[q.m][0]} pts, ${N(q.prize)}${q.why ? `\n   _Tie-break: ${q.why}_` : ''}`) };
    },
    war(C, g) {
      const w = C.weeks[g], s = m => net(L.gws[g].r[m]), mid = W / 2;
      return { title: 'The Weekly War', sub: `Gameweek ${w.id} head-to-head, net points, ₦1,000 a win`, h: w.battles.length * 72,
        body: y => w.battles.forEach((b, i) => {
          const t = y + i * 72; stripe(i, t - 4, 72); const st = m => ({ z: 27, w: b.w === m ? 800 : 400, c: b.w === m ? A : C1.dim, max: 380 });
          put(M[b.a].name, mid - 88, t + 34, { ...st(b.a), a: 'right' }); put(M[b.b].name, mid + 88, t + 34, st(b.b));
          put(s(b.a), mid - 16, t + 34, { ...st(b.a), a: 'right' }); put('–', mid, t + 34, { a: 'center', c: C1.dim }); put(s(b.b), mid + 16, t + 34, st(b.b));
          if (b.why) put(b.w === null ? 'Level on every tie-breaker, ₦500 each' : 'Tie-break: ' + b.why, mid, t + 58, { a: 'center', z: 19, c: A });
        }),
        text: w.battles.map(b => b.w === null ? `${M[b.a].name} ${s(b.a)}-${s(b.b)} ${M[b.b].name} (split)` :
          `${b.w === b.a ? '*' + M[b.a].name + '*' : M[b.a].name} ${s(b.a)}-${s(b.b)} ${b.w === b.b ? '*' + M[b.b].name + '*' : M[b.b].name}${b.why ? ` _(${b.why})_` : ''}`) };
    },
    month(C, g) {
      const id = L.gws[g].id, m = C.months.find(q => id >= q.from && id <= q.to), rows = m.rows.filter(r => r.pos <= 3);
      const all = m.to - m.from + 1, say = m.closed ? `final, ${all} of ${all} gameweeks played, net points` : `${Math.max(0, C.done - m.from + 1)} of ${all} gameweeks played, net points`;
      return { title: 'The Monthly Crown', sub: `${m.name}, ${say}`, live: !m.closed, pill: `Settled after GW${m.to}`, h: Math.max(1, rows.length) * 134,
        body: y => rows.forEach((r, i) => {
          const t = y + i * 134; box(P, t, W - 2 * P, 118, r.pos > 1 ? '#fff' : '#fbf1d2', 10);
          disc(r.pos, P + 48, t + 59, 32);
          put(M[r.m].name, P + 96, t + 52, { z: 34, w: 600, max: 540 });
          put(`${PRIZES.month[r.pos - 1][0]}${r.tied ? ', shared' : ''} · ${M[r.m].team}`, P + 96, t + 88, { z: 24, c: C1.dim, max: 560 });
          put(r.s, W - P - 230, t + 72, { a: 'right', z: 38, w: 800 });
          put(N(r.prize), W - P - 28, t + 72, { a: 'right', z: 34, w: 600, c: A });
        }),
        text: rows.map(r => `${r.pos}. ${M[r.m].name} (${M[r.m].team}): ${r.s} pts, ${N(r.prize)}${r.tied ? ' (shared)' : ''}`) };
    },
    table(C) {
      const head = [['GW', 660], ['Hits', 750], ['W–L', 870], ['Total', W - P]], tall = 74, low = 46;
      const top = C.overall.filter(o => o.pos <= 6).length, at = i => i < top ? i * tall : top * tall + 14 + (i - top) * low;
      return { title: 'Overall table', sub: `After gameweek ${C.now}, net points`, h: 44 + at(C.overall.length),
        body: y => { put('Manager', P + 128, y + 24, { z: 22, c: C1.dim }); head.forEach(([t, px]) => put(t, px, y + 24, { a: 'right', z: 22, c: C1.dim }));
          C.overall.forEach((o, i) => { const big = i < top, t = y + 44 + at(i), m = t + (big ? 46 : 32);
            if (big) box(P - 16, t, W - 2 * P + 32, tall - 6, o.pos === 1 ? '#fbeec4' : '#fff', 10); else stripe(i, t, low);
            put(o.pos, P + 32, m, { a: 'right', z: big ? 32 : 25, w: big ? 800 : 600 });
            if (big) { trophy(o.pos - 1, P + 82, t + 62, 58); put(M[o.m].name, P + 128, t + 32, { z: 27, w: 600, max: 390 }); put(`${PRIZES.crown[o.pos - 1][0]}, ${N(o.prize)}`, P + 128, t + 58, { z: 20, w: 600, c: A }); }
            else put(M[o.m].name, P + 60, m, { z: 25, max: 460 });
            [o.last, o.hits, o.wl.join('–')].forEach((v, k) => put(v, head[k][1], m, { a: 'right', z: 24, c: C1.dim }));
            put(o.s, W - P, m, { a: 'right', z: big ? 32 : 26, w: 800 }); }); },
        text: C.overall.map(o => `${o.pos}. ${M[o.m].name}: ${o.s}${o.pos <= 6 ? ` (${PRIZES.crown[o.pos - 1][0]})` : ''}`) };
    },
    money(C) {
      const cols = [['war', 'War', 480], ['glory', 'Glory', 585], ['month', 'Monthly', 695], ['special', 'Awards', 795], ['crown', 'Crown', 895]].map(c => [...c, c[0] === 'crown' ? A : COL[c[0] === 'special' ? 'awards' : c[0]].strong]);
      const paid = C.money.reduce((a, q) => a + q.total, 0), half = !C.special.find(s => s.end === 19).final;
      const later = C.done < 38 ? (half ? 'Halfway King is added after gameweek 19. ' : '') + 'The other awards and the Crown Race are added after gameweek 38.' : '';
      return { title: 'Season winnings', sub: `${N(paid)} won after gameweek ${C.done}`, final: true, h: 44 + C.money.length * 46 + (later ? 44 : 0),
        body: y => { put('Manager', P, y + 24, { z: 22, c: C1.dim }); cols.forEach(c => put(c[1], c[2], y + 24, { a: 'right', z: 22, w: 600, c: c[3] })); put('Total', W - P, y + 24, { a: 'right', z: 22, w: 600 });
          C.money.forEach((q, i) => { const t = y + 44 + i * 46; stripe(i, t, 46);
            put(M[q.m].name, P, t + 32, { z: 24, w: i < 3 ? 600 : 400, max: 338 });
            cols.forEach(c => put(q[c[0]] ? Math.round(q[c[0]]).toLocaleString('en-GB') : '–', c[2], t + 32, { a: 'right', z: 23, c: q[c[0]] ? c[3] : C1.dim }));
            put(N(q.total), W - P, t + 32, { a: 'right', z: 25, w: 800 }); });
          if (later) put(later, W / 2, y + 44 + C.money.length * 46 + 34, { a: 'center', z: 20, c: C1.dim, max: W - 80 }); },
        text: [...C.money.filter(q => q.total).map((q, i) => `${i + 1}. ${M[q.m].name}: ${N(q.total)}`), ...(later ? ['', `_${later}_`] : [])] };
    },
    awards(C) {
      const lead = s => s.top.length > 3 ? `${s.top.length} managers level` : s.top.map(t => M[t.m].name).join(', ');
      // Best managers behind the leader, so the group can see who is chasing
      const next = s => s.rank.filter(r => r.pos > 1).slice(0, 2).map(r => `${M[r.m].name} ${r.s}`).join(', ');
      return { title: 'Special awards', sub: C.special.every(s => s.final) ? 'Final winners' : `Standings after gameweek ${C.done}`, final: true, h: C.special.length * 176,
        body: y => C.special.forEach((s, i) => { const t = y + i * 176; box(P, t, W - 2 * P, 160, s.final ? '#fbf1d2' : '#fff', 10);
          put(s.name, P + 28, t + 40, { z: 26, w: 600, c: A }); put(N(s.prize), W - P - 28, t + 40, { a: 'right', z: 28, w: 600, c: A });
          put(lead(s), P + 28, t + 82, { z: 34, w: 800, max: 700 }); put(`${s.top[0].s} ${s.unit}`, W - P - 28, t + 82, { a: 'right', z: 30, w: 800 });
          put(s.final ? 'Winner' : 'Next: ' + next(s), P + 28, t + 114, { z: 22, max: 900 });
          put(s.rule, P + 28, t + 143, { z: 21, c: C1.dim, max: 900 }); }),
        text: C.special.map(s => `*${s.name}* (${N(s.prize)})\n${s.final ? 'Winner' : 'Leading'}: ${lead(s)}, ${s.top[0].s} ${s.unit}${s.final ? '' : `\nNext: ${next(s)}`}\n`) };
    },
    stats(C, g) {
      const s = L.gws[g].s, n = M.length, pc = v => Math.round(v / n * 100);
      if (!s) return null;
      const used = Object.keys(CHIP).map(k => [CHIP[k], L.gws[g].r.filter(r => r[4] === k).length]).filter(c => c[1]);
      const none = n - used.reduce((a, c) => a + c[1], 0), caps = s.cap.slice(0, 5);
      const parts = [['Captains', caps.map(c => [c[0], pc(c[1])])], ['Chips played', [...used, ['No chip', none]].map(c => [c[0], pc(c[1])])], ['Most owned', s.own.map(c => [c[0], pc(c[1])])], ['Our differentials: owned by under 10% of all FPL managers', s.mav.map(c => [c[0], pc(c[1]), c[2]])]].filter(p => p[1].length);
      return { title: 'Squad report', sub: `Gameweek ${L.gws[g].id}, share of our ${n} squads`, final: true, h: parts.reduce((a, p) => a + 92 + p[1].length * 46, 0),
        body: y => parts.forEach(([t, rows]) => { put(t, P, y + 40, { z: 30, w: 800 }); y += 62;
          rows.forEach(([name, v, all]) => { put(name, P, y + 29, { z: 25, max: 280 }); box(P + 300, y + 9, 470, 24, C1.line, 4); if (v) box(P + 300, y + 9, 4.7 * v, 24, A, 4);
            put(v + '%', P + 850, y + 30, { a: 'right', z: 26, w: 800 }); if (all !== undefined) put(`FPL ${Math.round(all)}%`, W - P, y + 29, { a: 'right', z: 21, c: C1.dim }); y += 46; }); y += 30; }),
        text: parts.flatMap(([t, rows]) => [`*${t}*`, ...rows.map(r => `${r[0]}: ${r[1]}%${r[2] !== undefined ? ` (FPL ${Math.round(r[2])}%)` : ''}`), '']) };
    }
  };

  const draw = () => {
    const g = +$('ugw').value, kind = $('ukind').value, G = L.gws[g];
    TH = COL[kind]; A = TH.strong;
    const d = make[kind](compute({ ...L, gws: L.gws.slice(0, g + 1) }), g);
    $('umsg').textContent = ''; blob = null;
    cv.hidden = $('ubtns').hidden = !d;
    if (!d) { $('umsg').textContent = `Squad data was not collected for gameweek ${G.id}. Pick a later gameweek.`; return; }
    const live = !d.final && (d.live || !G.finished), H = 290 + d.h + 130, pill = d.pill || 'Provisional';
    cv.width = W; cv.height = H; box(0, 0, W, H, TH.bg); wave(236, 0, TH.wave);
    const grad = x.createLinearGradient(0, 0, W, 220); grad.addColorStop(0, TH.dark); grad.addColorStop(1, TH.strong); wave(222, 0, grad);
    trophy(0, P + 50, 162, 112, '#f0cf70');
    put('MyMen FPL 2026/27', P + 128, 62, { z: 28, w: 600, c: '#ffe9b0' }); put(d.title, P + 128, 126, { z: 60, w: 800, c: '#fff' }); put(d.sub, P + 128, 172, { z: 27, c: '#fff', max: 830 });
    if (live) { font(26, 600); const pw = x.measureText(pill).width + 44; box(W - P - pw, 34, pw, 46, C1.gold, 23); put(pill, W - P - pw / 2, 66, { a: 'center', z: 26, w: 600, c: '#1b1a10' }); }
    d.body(290); wave(H - 92, H, TH.wave); wave(H - 78, H, grad); put(`Updated ${L.updated}`, W / 2, H - 26, { a: 'center', z: 23, c: '#fff' });
    words = [`*MyMen FPL: ${d.title}*`, d.sub + (live ? ' (provisional)' : ''), '', ...d.text].join('\n').trim();
    file = `mymen-gw${G.id}-${kind}.png`; cv.setAttribute('aria-label', words);
    cv.toBlob(b => { blob = b; let can = false; try { can = navigator.canShare?.({ files: [new File([b], file, { type: 'image/png' })] }); } catch {} $('ushare').hidden = !can || !!window.claude; }, 'image/png');
  };

  $('ukind').innerHTML = kinds.map(k => `<option value="${k[0]}">${k[1]}</option>`).join('');
  $('ugw').innerHTML = L.gws.map((G, i) => `<option value="${i}">Gameweek ${G.id}${G.finished ? '' : ' (provisional)'}</option>`).reverse().join('');
  // Start on the latest finished gameweek, which is the one to announce
  const last = L.gws.map(G => G.finished).lastIndexOf(true); $('ugw').value = Math.max(0, last);
  $('ugw').onchange = $('ukind').onchange = draw;
  $('usave').hidden = !!window.claude;     // Claude's preview blocks downloads; the GitHub page allows them
  $('usave').onclick = () => { if (!blob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $('ushare').onclick = () => navigator.share({ files: [new File([blob], file, { type: 'image/png' })] }).catch(() => {});
  $('ucopy').onclick = () => navigator.clipboard.writeText(words).then(() => { $('umsg').textContent = 'Copied. Paste it into WhatsApp.'; }, () => { $('umsg').textContent = 'Your browser blocked copying. Use the image instead.'; });
  draw(); Promise.all([400, 600, 800].map(w => document.fonts.load(`${w} 30px Archivo`))).then(draw, () => {});
}
