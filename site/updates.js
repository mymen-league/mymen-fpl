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
  const cv = $('card'), x = cv.getContext('2d'), P = 56;
  let W = 1080;   // picture width; the overall table is wider because it has more columns
  // Shared colours, then one theme per update: header dark to strong, curved edge, page, row stripe, first-place card.
  // light: true keeps the soft orange header instead of a dark one.
  const C1 = { gold: '#f1913b', ink: '#1e150d', dim: '#645a52', line: '#e2dacf', bar: '#ebe2d8' };
  const TH = {
    glory: { dark: '#ffdfba', strong: '#c2600f', wave: '#f1913b', bg: '#faf7f2', row: '#f4ebe1', hot: '#ffe3c2', light: true },
    war: { dark: '#ffdfba', strong: '#a85a12', wave: '#f1913b', bg: '#faf7f2', row: '#f4ebe1', hot: '#ffe3c2', light: true },
    month: { dark: '#4f0420', strong: '#8c1240', wave: '#dca03a', bg: '#fef9f2', row: '#f8e9dd', hot: '#fbe6c0' },
    table: { dark: '#063d1f', strong: '#0c6035', wave: '#dcae3c', bg: '#fdfcf4', row: '#edf3e1', hot: '#fbeec4' },
    fame: { dark: '#063d1f', strong: '#0c6035', wave: '#dcae3c', bg: '#fdfcf4', row: '#edf3e1', hot: '#fbeec4' },
    money: { dark: '#07363d', strong: '#0f5f69', wave: '#9fb3b8', bg: '#f7fafa', row: '#e3edee', hot: '#d9eaec' },
    awards: { dark: '#2b1a0e', strong: '#6b4219', wave: '#e0b030', bg: '#fcf8f1', row: '#f3e9da', hot: '#fbe9bd' },
    stats: { dark: '#ffdfba', strong: '#a85a12', wave: '#f1913b', bg: '#faf7f2', row: '#f4ebe1', hot: '#ffe3c2', light: true } };
  TH.lines = TH.war; TH.review = { dark: '#03497a', strong: '#0284c7', wave: '#f5b82e', bg: '#f5fafd', row: '#e3f2fb', hot: '#fdeeb9', value: '#c2500a', name: '#03497a', note: '#4d6b80' }; TH.race = TH.table; TH.person = TH.table;
  // Money column colours, the same as the prize colours on the page
  const COL = { war: '#1b3a70', glory: '#c2600f', month: '#8c1240', awards: '#6b4219' };
  const MEDAL = ['#f0b429', '#cfd3d6', '#d59a63'];
  let A = TH.glory.strong, T = TH.glory;
  const kinds = [['glory', 'Gameweek winners'], ['war', 'Head-to-head results'], ['month', 'Monthly winners'], ['table', 'Overall table'], ['money', 'Season winnings'], ['awards', 'Special awards'], ['review', 'Gameweek review'], ['lines', 'This week\'s battles'], ['race', 'Title race'], ['stats', 'Captains, chips and ownership'], ['fame', 'Hall of Fame']];
  const M = L.managers, CHIP = { W: 'Wildcard', F: 'Free Hit', B: 'Bench Boost', T: 'Triple Captain' };
  let blob = null, words = '', file = '', person = 0, prov = false;
  // A gameweek whose matches are all over is worked out as if final, and every image says Provisional
  const asOf = g => ({ ...L, gws: L.gws.slice(0, g + 1).map(G => G.over && !G.finished ? { ...G, finished: true } : G) });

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
  const stripe = (i, t, h) => { if (i % 2 === 0) box(P - 16, t, W - 2 * P + 32, h, T.row, 8); };
  // White card with a coloured edge; the first-place card glows orange
  const card = (px, t, w, h, hot) => {
    x.save(); x.beginPath(); x.roundRect(px, t, w, h, 18); x.clip();
    const g = x.createLinearGradient(px, t, px + w, t + h); g.addColorStop(0, hot ? T.hot : '#fff'); g.addColorStop(1, hot ? '#fffdf8' : '#fff');
    x.fillStyle = g; x.fillRect(px, t, w, h); if (!hot) { x.fillStyle = A; x.fillRect(px, t, 8, h); } x.restore();
    x.strokeStyle = hot ? T.wave : C1.line; x.lineWidth = hot ? 3 : 2; x.beginPath(); x.roundRect(px, t, w, h, 18); x.stroke();
  };
  // The curved edge under the dark headers and above the footer
  const wave = (y, to, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(W * .3, y + 40, W * .55, y - 30, W, y + 6); x.lineTo(W, to); x.lineTo(0, to); x.fill(); };
  const trophy = (i, cx, base, px, c) => { const q = TROPHIES[i], k = px * (c ? 1 : q.s) / 48; x.save(); x.translate(cx - 24 * k, base - 46 * k); x.scale(k, k); x.fillStyle = x.strokeStyle = c || q.c; x.lineWidth = 3; x.fill(new Path2D(q.f)); if (q.l) x.stroke(new Path2D(q.l)); if (q.ring) { x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.arc(24, 21, 10, 0, 7); x.stroke(); } x.restore(); };

  // Each builder returns { title, sub, h, body(y), text } for the picked gameweek g
  const make = {
    glory(C, g) {
      const w = C.weeks[g], r = L.gws[g].r;
      return { title: 'Gameweek Glory', sub: `Gameweek ${w.id} winners, gross points`, h: w.glory.length * 134,
        body: y => w.glory.forEach((q, i) => {
          const t = y + i * 134; card(P, t, W - 2 * P, 118, !i);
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
      const all = m.to - m.from + 1, say = m.closed && !prov ? `final, ${all} of ${all} gameweeks played, net points` : `${Math.max(0, C.done - m.from + 1)} of ${all} gameweeks played, net points`;
      return { title: 'The Monthly Crown', sub: `${m.name}, ${say}`, live: !m.closed, pill: m.closed || prov ? 'Provisional' : `Settled after GW${m.to}`, h: Math.max(1, rows.length) * 134,
        body: y => rows.forEach((r, i) => {
          const t = y + i * 134; card(P, t, W - 2 * P, 118, r.pos === 1);
          disc(r.pos, P + 48, t + 59, 32);
          put(M[r.m].name, P + 96, t + 52, { z: 34, w: 600, max: 540 });
          put(`${PRIZES.month[r.pos - 1][0]}${r.tied ? ', shared' : ''} · ${M[r.m].team}`, P + 96, t + 88, { z: 24, c: C1.dim, max: 560 });
          put(r.s, W - P - 230, t + 72, { a: 'right', z: 38, w: 800 });
          put(N(r.prize), W - P - 28, t + 72, { a: 'right', z: 34, w: 600, c: A });
        }),
        text: rows.map(r => `${r.pos}. ${M[r.m].name} (${M[r.m].team}): ${r.s} pts, ${N(r.prize)}${r.tied ? ' (shared)' : ''}`) };
    },
    table(C) {
      // The full picture for each manager: points, then every kind of winnings, then the running total.
      // "Won so far" becomes "Total winnings" once gameweek 38 is final.
      const over = C.done === 38, cash = Object.fromEntries(C.money.map(q => [q.m, q])), n = v => v ? Math.round(v).toLocaleString('en-GB') : '–';
      const cols = [['Total', 'points', 530, o => o.s, C1.ink], ['Season', 'winnings', 665, o => n(cash[o.m].crown), A], ['Weekly', 'winnings', 770, o => n(cash[o.m].glory), COL.glory], ['Monthly', 'winnings', 875, o => n(cash[o.m].month), COL.month],
        ['H2H', 'winnings', 978, o => n(cash[o.m].war), COL.war], ['Award', 'winnings', 1080, o => n(cash[o.m].special), COL.awards], [over ? 'Total' : 'Won', over ? 'winnings' : 'so far', W - P, o => N(cash[o.m].total), A]];
      const half = !C.special.find(q => q.end === 19).final, later = over ? 'Total winnings = season + weekly + monthly + H2H + awards' : `Season winnings are added after gameweek 38. ${half ? 'The first award, Halfway King, is added after gameweek 19.' : 'The remaining awards are added then too.'}`;
      const tall = 78, low = 46, top = C.overall.filter(o => o.pos <= 6).length, at = i => i < top ? i * tall : top * tall + 14 + (i - top) * low;
      return { title: over ? 'Final table and winnings' : 'Overall table', sub: over ? `Season complete. ${N(C.money.reduce((a, q) => a + q.total, 0))} won in total` : `After gameweek ${C.now}, net points`, h: 56 + at(C.overall.length) + 56,
        body: y => { put('Manager', P + 124, y + 30, { z: 21, w: 600, c: C1.dim });
          cols.forEach(([p, q, px, , c]) => { put(p, px, y + 8, { a: 'right', z: 21, w: 600, c }); put(q, px, y + 32, { a: 'right', z: 21, w: 600, c }); });
          C.overall.forEach((o, i) => { const big = i < top, t = y + 56 + at(i), m = t + (big ? 45 : 32), nx = P + (big ? 124 : 60);
            if (big) card(P - 16, t, W - 2 * P + 32, tall - 8, o.pos === 1); else stripe(i, t, low);
            put(o.pos, P + 32, m, { a: 'right', z: big ? 30 : 24, w: big ? 800 : 600 });
            if (big) { trophy(o.pos - 1, P + 80, t + 63, 58); put(M[o.m].name, nx, t + 32, { z: 27, w: 600, max: 285 }); put(PRIZES.crown[o.pos - 1][0], nx, t + 58, { z: 20, w: 600, c: A }); }
            else put(M[o.m].name, nx, m, { z: 24, max: 345 });
            cols.forEach(([, , px, v, c], k) => { const s = v(o), end = !k || k === 6; put(s, px, m, { a: 'right', z: end ? (big ? 28 : 25) : 23, w: end ? 800 : 400, c: s === '–' ? C1.dim : c }); }); });
          put(later, W / 2, y + 56 + at(C.overall.length) + 40, { a: 'center', z: 21, c: C1.dim, max: W - 90 }); },
        text: C.overall.map(o => { const q = cash[o.m], bits = [['season', q.crown], ['weekly', q.glory], ['monthly', q.month], ['H2H', q.war], ['awards', q.special]].filter(b => b[1]);
          return `${o.pos}. *${M[o.m].name}*: ${o.s} pts, ${N(q.total)}${bits.length ? `\n   ${bits.map(b => `${b[0]} ${n(b[1])}`).join(', ')}` : ''}`; }) };
    },
    money(C) {
      // What each manager won along the way. The season prizes for 1st to 6th are left out on purpose:
      // they belong to the Overall table, which is the final update of the season.
      const list = C.money.map(q => ({ ...q, sum: q.total - q.crown })).sort((a, b) => b.sum - a.sum);
      const cols = [['war', 'War', 540], ['glory', 'Glory', 660], ['month', 'Monthly', 780], ['special', 'Awards', 890]].map(c => [...c, COL[c[0] === 'special' ? 'awards' : c[0]]]);
      const won = list.reduce((a, q) => a + q.sum, 0), half = !C.special.find(s => s.end === 19).final;
      const later = `${C.done === 38 ? '' : half ? 'Halfway King is added after gameweek 19, the other awards after gameweek 38. ' : 'The remaining awards are added after gameweek 38. '}Season prizes are shown in the Overall table.`;
      return { title: 'Season winnings', sub: `${N(won)} won after gameweek ${C.done}`, final: true, h: 44 + list.length * 46 + 44,
        body: y => { put('Manager', P, y + 24, { z: 22, c: C1.dim }); cols.forEach(c => put(c[1], c[2], y + 24, { a: 'right', z: 22, w: 600, c: c[3] })); put('Total', W - P, y + 24, { a: 'right', z: 22, w: 600 });
          list.forEach((q, i) => { const t = y + 44 + i * 46; stripe(i, t, 46);
            put(M[q.m].name, P, t + 32, { z: 24, w: i < 3 ? 600 : 400, max: 385 });
            cols.forEach(c => put(q[c[0]] ? Math.round(q[c[0]]).toLocaleString('en-GB') : '–', c[2], t + 32, { a: 'right', z: 23, c: q[c[0]] ? c[3] : C1.dim }));
            put(N(q.sum), W - P, t + 32, { a: 'right', z: 25, w: 800 }); });
          put(later, W / 2, y + 44 + list.length * 46 + 34, { a: 'center', z: 20, c: C1.dim, max: W - 80 }); },
        text: [...list.filter(q => q.sum).map((q, i) => `${i + 1}. ${M[q.m].name}: ${N(q.sum)}`), '', `_${later}_`] };
    },
    fame(C) {
      const list = seasons(L, C), roll = honours(list).filter(h => h.at[0]), row = 46, left = P + 24;
      const tall = s => 56 + 104 + Math.ceil((s.places.length - 1) / 2) * 74 + 26, top = 104 + roll.length * row + 40;
      return { title: 'Hall of Fame', sub: `${list.at(-1).season} to ${list[0].season}`, final: true, h: top + list.reduce((a, s) => a + tall(s), 0),
        body: y => {
          put('Champions', P, y + 28, { z: 30, w: 800 }); [['Titles', 800], ['Paid places', W - P]].forEach(([t, px]) => put(t, px, y + 74, { a: 'right', z: 21, w: 600, c: C1.dim }));
          roll.forEach((h, i) => { const t = y + 90 + i * row; stripe(i, t, row); put(h.name, P, t + 32, { z: 26, w: 600 }); for (let k = 0; k < h.at[0]; k++) trophy(0, 570 + k * 46, t + 39, 34); put(h.at[0], 800, t + 32, { a: 'right', z: 27, w: 800, c: A }); put(h.total, W - P, t + 32, { a: 'right', z: 25 }); });
          let t = y + top;
          for (const s of list) {
            put(s.season, P, t + 34, { z: 32, w: 800, c: A }); t += 56;
            const [n, team, pts] = s.places[0]; card(P, t, W - 2 * P, 92, true); trophy(0, P + 58, t + 78, 66); put(n, P + 118, t + 43, { z: 33, w: 800, max: 600 }); put(team ? `Champion, ${team}` : 'Champion', P + 118, t + 74, { z: 22, c: C1.dim }); if (pts) put(`${pts} pts`, W - P - 28, t + 57, { a: 'right', z: 28, w: 800 });
            t += 104;
            s.places.slice(1).forEach(([n, team, pts, pos], i) => { const px = P + (i % 2) * 492, r = t + Math.floor(i / 2) * 74, p = pos || i + 2; card(px, r, 476, 64, false); trophy(p - 1, px + 44, r + 53, 46); put(`${p}. ${n}`, px + 82, r + 29, { z: 23, w: 600, max: 380 }); put([team, pts && `${pts} pts`].filter(Boolean).join(', ') || ' ', px + 82, r + 53, { z: 18, c: C1.dim, max: 380 }); });
            t += Math.ceil((s.places.length - 1) / 2) * 74 + 26;
          } },
        text: [...list.map(s => `*${s.season}*\n${s.places.map(([n, , , pos], i) => `${pos || i + 1}. ${n}`).join('\n')}\n`), '*Titles*', ...roll.map(h => `${h.name}: ${h.at[0]}`)] };
    },
    // Battles for a gameweek already under way. FPL only shows teams after the deadline,
    // so this can never be posted early enough to remind anyone to set a team.
    lines(C, g) {
      const G = L.gws[g], was = g ? compute({ ...L, gws: L.gws.slice(0, g) }) : null, by = was ? Object.fromEntries(was.overall.map(o => [o.m, o])) : {};
      const info = m => { const o = by[m], r = G.r[m]; return [o && `${o.pos}${['th', 'st', 'nd', 'rd'][o.pos % 100 > 10 && o.pos % 100 < 14 ? 0 : o.pos % 10] || 'th'}`, o && `W${o.wl[0]} L${o.wl[1]}`, r[6] && `(C) ${r[6]}`, CHIP[r[4]]].filter(Boolean).join(' · '); };
      return { title: 'Battle lines', sub: `Gameweek ${G.id}: teams are locked, 18 battles`, final: true, h: G.battles.length * 84,
        body: y => G.battles.forEach(([a, b], i) => { const t = y + i * 84, mid = W / 2; stripe(i, t, 84);
          put(M[a].name, mid - 44, t + 36, { a: 'right', z: 27, w: 600, max: 430 }); put(M[b].name, mid + 44, t + 36, { z: 27, w: 600, max: 430 }); put('v', mid, t + 48, { a: 'center', z: 26, w: 800, c: A });
          put(info(a), mid - 44, t + 66, { a: 'right', z: 21, c: C1.dim, max: 430 }); put(info(b), mid + 44, t + 66, { z: 21, c: C1.dim, max: 430 }); }),
        text: G.battles.map(([a, b]) => `*${M[a].name}* v *${M[b].name}*\n   ${info(a)} | ${info(b)}`) };
    },
    review(C, g) {
      const G = L.gws[g], r = G.r, w = C.weeks[g], all = M.map((_, m) => m), who = ms => ms.length > 2 ? `${M[ms[0]].name} and ${ms.length - 1} others` : ms.map(m => M[m].name).join(' and ');
      const top = (f, ms = all) => { const v = ms.length ? Math.max(...ms.map(f)) : 0; return [v, ms.filter(m => f(m) === v)]; };
      const gap = b => Math.abs(net(r[b.a]) - net(r[b.b])), pair = b => { const k = b.w === b.b ? [b.b, b.a] : [b.a, b.b]; return [`${M[k[0]].name} beat ${M[k[1]].name}`, `${net(r[k[0]])}–${net(r[k[1]])}`]; };
      const near = [...w.battles].filter(b => b.w !== null).sort((a, b) => gap(a) - gap(b)), mv = Object.fromEntries(C.overall.map(o => [o.m, o.move])), pl = n => n === 1 ? '1 place' : `${n} places`;
      const [hi, hiM] = top(m => r[m][0]), [lo, loM] = top(m => -r[m][0]), [up, upM] = top(m => mv[m]), [dn, dnM] = top(m => -mv[m]), [cp, cpM] = top(m => r[m][2]), [hit, hitM] = top(m => r[m][1]);
      const used = all.filter(m => r[m][4]), [ch, chM] = top(m => r[m][0], used), hasBench = r[0].length > 7, [be, beM] = hasBench ? top(m => r[m][7]) : [0, []];
      const cap = r[cpM[0]][6] && cpM.every(m => r[m][6] === r[cpM[0]][6]) ? ` with ${r[cpM[0]][6]}` : '';
      const last = near.at(-1), items = [['Highest score', `${hi} pts`, who(hiM), 'Gross points'], ['Lowest score', `${-lo} pts`, who(loM), 'Gross points'],
        ['Closest battle', pair(near[0])[1], pair(near[0])[0], near[0].why ? `On ${near[0].why}` : 'Net points'], ['Biggest battle win', pair(last)[1], pair(last)[0], `By ${gap(last)} net points`],
        ...(g ? [['Biggest climb', up > 0 ? pl(up) : '–', up > 0 ? who(upM) : 'Nobody moved up', 'In our overall table'], ['Biggest drop', dn > 0 ? pl(dn) : '–', dn > 0 ? who(dnM) : 'Nobody dropped', 'In our overall table']] : []),
        ['Best captain', `${cp} pts`, who(cpM), `Captain points${cap}`], ['Biggest hit', hit ? `−${hit} pts` : 'None', hit ? who(hitM) : 'Nobody took a hit', 'Spent on extra transfers'],
        ['Best chip', used.length ? `${ch} pts` : 'None', used.length ? who(chM) : 'No chips played', used.length ? [...new Set(chM.map(m => CHIP[r[m][4]]))].join(', ') : ' '], ...(hasBench ? [['Left on the bench', `${be} pts`, who(beM), 'Points that did not count']] : [])];
      return { title: 'Gameweek review', sub: `Gameweek ${G.id}, the best and worst of it`, h: Math.ceil(items.length / 2) * 176,
        body: y => items.forEach(([t, v, n, d], i) => { const px = P + (i % 2) * 492, q = y + Math.floor(i / 2) * 176; card(px, q, 476, 160, !i);
          put(t, px + 28, q + 40, { z: 23, w: 600, c: '#0273ae' }); put(v, px + 28, q + 86, { z: 40, w: 800, c: T.value }); put(n, px + 28, q + 117, { z: 23, w: 600, c: T.name, max: 425 }); put(d, px + 28, q + 143, { z: 19, c: T.note, max: 425 }); }),
        text: items.map(([t, v, n, d]) => `*${t}:* ${n}, ${v}${/chip|captain/i.test(t) && d.trim() ? ` (${d})` : ''}`) };
    },
    // One manager's statement: every gameweek, how each battle was decided, and where the money came from
    person(C) {
      const m = person, o = C.overall.find(q => q.m === m), q = C.money.find(z => z.m === m), place = ['1st', '2nd', '3rd', '4th', '5th'];
      const rows = C.weeks.map((w, k) => { const r = L.gws[k].r[m], b = w.battles.find(z => z.a === m || z.b === m), op = b.a === m ? b.b : b.a, won = b.w === m, gl = w.glory.findIndex(z => z.m === m);
        const res = w.finished ? b.w === null ? 'Split' : won ? 'Won' : 'Lost' : b.w === null ? 'Level' : won ? 'Ahead' : 'Behind';
        return { id: w.id, fin: w.finished, r, res, line: `${res} ${net(r)}–${net(L.gws[k].r[op])} v ${M[op].name}`, why: b.why && (b.w === null ? 'Level on every tie-breaker' : `Tie-break: ${b.why}`), gl: gl < 0 ? '' : place[gl], cash: (b.w === null ? 500 : won ? 1000 : 0) + (gl < 0 ? 0 : w.glory[gl].prize) }; });
      const paidMonths = C.months.filter(z => z.closed).map(z => [z.name, z.rows.find(r => r.m === m)]).filter(z => z[1].prize), fin = rows.filter(r => r.fin).length;
      const sums = [['Weekly winnings (Gameweek Glory)', q.glory, (k => `${k} top-five finish${k === 1 ? '' : 'es'}`)(rows.filter(r => r.fin && r.gl).length)], ['Head-to-head winnings', q.war, `${o.wl[0]} battles won of ${fin}`], ['Monthly winnings', q.month, paidMonths.map(z => `${z[0]}${z[1].tied ? ' (shared)' : ''}`).join(', ') || 'None yet'], ['Award winnings', q.special, C.special.filter(s => s.final && s.top.some(t => t.m === m)).map(s => s.name).join(', ') || 'None yet'], ['Season winnings', q.crown, C.done === 38 ? `Finished ${o.pos}` : 'Added after gameweek 38']];
      const tall = r => r.why ? 68 : 46, body = rows.reduce((a, r) => a + tall(r), 0), hits = rows.reduce((a, r) => a + r.r[1], 0), last = rows.at(-1);
      return { title: M[m].name, sub: `${M[m].team}, ${last.fin ? `statement after gameweek ${C.now}` : `gameweek ${C.now} is not final yet`}`, final: true, h: 128 + 44 + body + 40 + sums.length * 62 + 84 + 130,
        body: y => {
          [['Position', `${o.tied ? '=' : ''}${o.pos}`], ['Net points', o.s], ['Lost to hits', hits], ['Won so far', N(q.total)]].forEach(([t, v], i) => { const px = P + i * 286; card(px, y, 270, 100, i === 3); put(t, px + 24, y + 36, { z: 21, w: 600, c: A }); put(v, px + 24, y + 78, { z: 34, w: 800, max: 225 }); });
          let t = y + 128; [['GW', P + 36, 1], ['Points', P + 126, 1], ['Hits', P + 200, 1], ['Net', P + 274, 1], ['Captain', P + 304], ['Head-to-head', P + 535], ['Top 5', W - P - 140, 1], ['Won', W - P, 1]].forEach(([s, px, r]) => put(s, px, t + 28, { a: r ? 'right' : 'left', z: 21, w: 600, c: C1.dim })); t += 44;
          rows.forEach((r, i) => { const b = t + 32; stripe(i, t, tall(r)); put(r.id, P + 36, b, { a: 'right', z: 23, w: 600 }); put(r.r[0], P + 126, b, { a: 'right', z: 23 }); put(r.r[1] ? `−${r.r[1]}` : '–', P + 200, b, { a: 'right', z: 23, c: r.r[1] ? '#b3372a' : C1.dim }); put(net(r.r), P + 274, b, { a: 'right', z: 24, w: 800 });
            put(`${r.r[6] || 'Captain'} ${r.r[2]}`, P + 304, b, { z: 22, max: 215 }); put(r.line, P + 535, b, { z: 22, w: /Won|Ahead/.test(r.res) ? 600 : 400, c: /Won|Ahead/.test(r.res) ? A : C1.ink, max: 390 }); if (r.why) put(r.why, P + 535, b + 24, { z: 18, c: C1.dim, max: 440 });
            put(r.gl || '–', W - P - 140, b, { a: 'right', z: 22, c: r.gl ? COL.glory : C1.dim }); put(!r.fin ? 'Not final' : r.cash ? N(r.cash) : '–', W - P, b, { a: 'right', z: r.fin ? 23 : 20, w: r.fin && r.cash ? 800 : 400, c: r.fin && r.cash ? C1.ink : C1.dim }); t += tall(r); });
          t += 40; sums.forEach(([s, v, d]) => { put(s, P, t + 24, { z: 25, w: 600 }); put(d, P, t + 48, { z: 19, c: C1.dim, max: 700 }); put(v ? N(v) : '–', W - P, t + 32, { a: 'right', z: 26, w: 600 }); box(P, t + 58, W - 2 * P, 1.5, C1.line); t += 62; });
          card(P, t + 6, W - 2 * P, 66, true); put('Won so far', P + 24, t + 49, { z: 29, w: 800 }); put(N(q.total), W - P - 24, t + 49, { a: 'right', z: 32, w: 800, c: A }); t += 84;
          put('Is this correct?', P, t + 44, { z: 26, w: 800 }); put('Compare it with the points in your FPL app. If a week looks wrong, reply with the gameweek number.', P, t + 78, { z: 21, c: C1.dim, max: W - 2 * P }); },
        text: [...rows.map(r => `GW${r.id}: ${r.r[0]} pts${r.r[1] ? `, hits −${r.r[1]}` : ''}. ${r.line}${r.why ? ` (${r.why})` : ''}${r.gl ? `. ${r.gl} in Gameweek Glory` : ''}. ${r.fin ? r.cash ? `*${N(r.cash)}*` : 'No winnings' : 'Not final'}`), '', ...sums.map(s => `${s[0]}: ${N(s[1])}`), `*Won so far: ${N(q.total)}*`, '', 'Is this correct? If a week looks wrong, reply with the gameweek number.'] };
    },
    race(C, g) {
      // Points behind the leader, week by week, for today's top six. The leader's line runs along the top.
      const six = C.overall.slice(0, 6), LINE = ['#0c6035', '#e0702a', '#2a5fb0', '#c0304f', '#b8860b', '#0095a8'], sum = M.map(() => 0), back = six.map(() => []);
      for (let k = 0; k <= g; k++) { L.gws[k].r.forEach((r, m) => sum[m] += net(r)); const best = Math.max(...sum); six.forEach((o, i) => back[i].push(best - sum[o.m])); }
      const most = Math.max(20, ...back.flat()), step = most > 150 ? 50 : most > 60 ? 20 : 10, end = Math.ceil(most / step) * step, hgt = 900;
      return { title: 'Title race', sub: `Points behind the leader, gameweeks 1 to ${L.gws[g].id}`, h: hgt + 110,
        body: y => { const l = P + 84, rt = W - 430, tp = y + 30, X = k => g ? l + (rt - l) * k / g : l, Y = v => tp + hgt * v / end;
          for (let v = 0; v <= end; v += step) { x.fillStyle = C1.line; x.fillRect(l, Y(v) - 1, rt - l, v ? 1.5 : 3); put(v ? `−${v}` : 'Leader', l - 14, Y(v) + 9, { a: 'right', z: 25, c: C1.dim }); }
          const every = g > 24 ? 2 : 1; for (let k = 0; k <= g; k++) if ((g - k) % every === 0) put(L.gws[k].id, X(k), tp + hgt + 40, { a: 'center', z: 25, c: C1.dim });
          put('Gameweek', (l + rt) / 2, tp + hgt + 80, { a: 'center', z: 25, c: C1.dim });
          let prev = -99; six.map((o, i) => ({ o, i, at: Y(back[i][g]) })).reverse().forEach(({ i }) => { x.strokeStyle = LINE[i]; x.lineWidth = 7; x.lineJoin = 'round'; x.beginPath(); back[i].forEach((v, k) => k ? x.lineTo(X(k), Y(v)) : x.moveTo(X(k), Y(v))); x.stroke(); });
          six.forEach((o, i) => { const at = Y(back[i][g]), ly = prev = Math.max(at, prev + 82); x.strokeStyle = C1.line; x.lineWidth = 2; x.beginPath(); x.moveTo(rt + 10, at); x.lineTo(rt + 34, ly); x.stroke();
            x.beginPath(); x.arc(rt, at, 12, 0, 7); x.fillStyle = LINE[i]; x.fill(); x.strokeStyle = T.bg; x.lineWidth = 3; x.stroke(); box(rt + 38, ly - 22, 10, 62, LINE[i], 5);
            put(M[o.m].name, rt + 62, ly + 4, { z: 31, w: 600, max: 310 }); put(back[i][g] ? `${o.s} pts, ${back[i][g]} behind` : `${o.s} pts, leader`, rt + 62, ly + 37, { z: 25, c: C1.dim, max: 310 }); }); },
        text: six.map((o, i) => `${o.pos}. ${M[o.m].name}: ${o.s} pts${back[i][g] ? `, ${back[i][g]} behind` : ', leader'}`) };
    },
    awards(C) {
      const lead = s => s.top.length > 3 ? `${s.top.length} managers level` : s.top.map(t => M[t.m].name).join(', ');
      // Best managers behind the leader, so the group can see who is chasing
      const next = s => s.rank.filter(r => r.pos > 1).slice(0, 2).map(r => `${M[r.m].name} ${r.s}`).join(', ');
      return { title: 'Special awards', sub: C.special.every(s => s.final) ? 'Final winners' : `Standings after gameweek ${C.done}`, final: true, h: C.special.length * 176,
        body: y => C.special.forEach((s, i) => { const t = y + i * 176; card(P, t, W - 2 * P, 160, s.final);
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
          rows.forEach(([name, v, all], i) => { put(name, P, y + 29, { z: 25, max: 280 }); box(P + 300, y + 9, 470, 24, C1.bar, 12); if (v) box(P + 300, y + 9, Math.max(24, 4.7 * v), 24, i ? '#c88a4f' : T.wave, 12);
            put(v + '%', P + 850, y + 30, { a: 'right', z: 26, w: 800 }); if (all !== undefined) put(`FPL ${Math.round(all)}%`, W - P, y + 29, { a: 'right', z: 21, c: C1.dim }); y += 46; }); y += 30; }),
        text: parts.flatMap(([t, rows]) => [`*${t}*`, ...rows.map(r => `${r[0]}: ${r[1]}%${r[2] !== undefined ? ` (FPL ${Math.round(r[2])}%)` : ''}`), '']) };
    }
  };

  // Draws one update on the canvas. Returns false when there is nothing to show.
  const paint = (kind, g) => {
    const G = L.gws[g]; prov = !!G.over && !G.finished;
    T = TH[kind]; A = T.strong; W = { table: 1290, race: 1760, person: 1240 }[kind] || 1080;
    const d = make[kind](compute(asOf(g)), g);
    if (!d) return false;
    const live = prov ? !['lines', 'fame'].includes(kind) : !d.final && (d.live || !G.finished), H = 290 + d.h + 130, pill = d.pill || 'Provisional';
    cv.width = W; cv.height = H; box(0, 0, W, H, T.bg);
    const shade = x.createLinearGradient(0, 0, W, 220); shade.addColorStop(0, T.dark); shade.addColorStop(1, T.light ? '#fff6ea' : T.strong);
    if (T.light) { x.fillStyle = shade; x.fillRect(0, 0, W, 220); box(0, 0, W, 16, T.wave); box(0, 218, W, 4, T.wave); } else { wave(236, 0, T.wave); wave(222, 0, shade); }
    trophy(0, P + 50, 172, 116, T.light ? T.wave : '#f0cf70');
    put('MyMen FPL 2026/27', P + 128, 74, { z: 27, w: 600, c: T.light ? A : '#f7e2a6' }); put(d.title, P + 128, 136, { z: 58, w: 800, max: 830, c: T.light ? C1.ink : '#fff' }); put(d.sub, P + 128, 180, { z: 27, c: T.light ? C1.dim : '#fff', max: 830 });
    if (live) { font(26, 600); const pw = x.measureText(pill).width + 44; box(W - P - pw, 40, pw, 46, C1.gold, 23); put(pill, W - P - pw / 2, 72, { a: 'center', z: 26, w: 600, c: '#1b1a10' }); }
    d.body(290); if (!T.light) { wave(H - 96, H, T.wave); wave(H - 82, H, shade); } else box(P, H - 78, W - 2 * P, 2, C1.line);
    put('MyMen FPL', P, H - 28, { z: 23, w: 600, c: T.light ? A : '#f7e2a6' }); put(`Updated ${L.updated}`, W - P, H - 28, { a: 'right', z: 22, c: T.light ? C1.dim : '#fff' });
    words = [`*MyMen FPL: ${d.title}*`, d.sub + (live ? ' (provisional)' : ''), '', ...d.text, ...(prov && live ? ['', '_Provisional: FPL may still make small changes._'] : [])].join('\n').trim();
    file = `mymen-gw${G.id}-${kind}.png`; cv.setAttribute('aria-label', words); return true;
  };
  // Every image in the weekly pack for one gameweek
  const packList = G => ['glory', 'war', ...(L.months.some(m => m[2] === G.id) ? ['month'] : []), ...([19, 38].includes(G.id) ? ['awards'] : []), 'table', 'review', ...(G.id === 38 ? ['fame'] : [])];
  // Compares the first full provisional result with the points as they stand now.
  // Returns null when there is no provisional copy, otherwise what changed and which images to share again.
  const changes = g => {
    const G = L.gws[g]; if (!G.first || !(G.finished || G.over)) return null;
    const keep = prov, list = packList(G).filter(k => k !== 'fame');
    const look = () => { const C = compute(asOf(g)); return { C, text: Object.fromEntries(list.map(k => { const d = make[k](C, g); return [k, d ? d.text.join('\n') : '']; })) }; };
    let was, now;
    prov = false;
    try { L.gws[g] = { ...G, r: G.first.r }; was = look(); L.gws[g] = G; now = look(); } finally { L.gws[g] = G; prov = keep; }
    const out = [], old = G.first.r, name = m => M[m].name, place = p => ['1st', '2nd', '3rd'][p - 1] || p + 'th';
    was.C.weeks[g].glory.forEach((q, i) => { const n = now.C.weeks[g].glory[i]; if (n.m !== q.m) out.push(`Gameweek Glory ${place(i + 1)}: now ${name(n.m)}, was ${name(q.m)}`); });
    was.C.weeks[g].battles.forEach((b, i) => { const n = now.C.weeks[g].battles[i], who = w => w === null ? 'a split' : name(w); if (n.w !== b.w) out.push(`${name(b.a)} v ${name(b.b)}: now ${who(n.w)}, was ${who(b.w)}`); });
    if (list.includes('month')) {
      const top = C => { const m = C.months.find(q => q.to === G.id); return m.rows.filter(r => r.pos <= 3).map(r => `${place(r.pos)} ${name(r.m)}`).join(', '); };
      if (top(was.C) !== top(now.C)) out.push(`Monthly Crown: now ${top(now.C)}. It was ${top(was.C)}`);
    }
    const pos = C => Object.fromEntries(C.overall.map(o => [o.m, o.pos])), a = pos(was.C), b = pos(now.C);
    now.C.overall.forEach(o => { if (a[o.m] !== b[o.m]) out.push(`Overall table: ${name(o.m)} is now ${place(b[o.m])}, was ${place(a[o.m])}`); });
    if (list.includes('awards')) now.C.special.forEach((s, i) => { const t = q => q.top.map(o => name(o.m)).join(' and '); if (t(s) !== t(was.C.special[i])) out.push(`${s.name}: now ${t(s)}, was ${t(was.C.special[i])}`); });
    const scores = G.r.map((r, m) => r[0] - old[m][0] ? `${name(m)}: ${r[0]}, was ${old[m][0]}` : '').filter(Boolean);
    const again = list.filter(k => was.text[k] !== now.text[k]).map(k => kinds.find(q => q[0] === k)[1]);
    return { out, scores, again, same: !out.length && !scores.length && !again.length };
  };
  const showChanges = () => {
    const g = +$('ugw').value, G = L.gws[g], c = changes(g), box = $('diff'); box.hidden = !c; if (!c) return;
    const add = (tag, text, to = box) => { const e = document.createElement(tag); e.textContent = text; to.append(e); return e; };
    box.replaceChildren(); add('b', G.finished ? 'Final against provisional' : 'Changes since the first provisional results');
    add('p', c.same ? G.finished ? 'No change. What you shared still stands.' : 'No change so far.' : c.out.length ? 'These results changed:' : 'No winner or table position changed, only the details below.');
    if (c.out.length) { const u = add('ul', ''); c.out.forEach(t => add('li', t, u)); }
    if (c.scores.length) { add('p', 'Points that changed:'); const u = add('ul', ''); c.scores.forEach(t => add('li', t, u)); }
    if (c.again.length) add('p', `Share again: ${c.again.join(', ')}.`);
    add('small', `Compared with the scores saved on ${G.first.at}.`);
  };
  const canShare = files => { try { return !window.claude && !!navigator.canShare?.({ files }); } catch { return false; } };
  const asFile = (b, n) => new File([b], n, { type: 'image/png' });
  const draw = () => {
    const g = +$('ugw').value, kind = $('ukind').value, G = L.gws[g], ok = paint(kind, g); blob = null;
    cv.hidden = $('ubtns').hidden = !ok;
    $('umsg').textContent = !ok ? `Squad data was not collected for gameweek ${G.id}. Pick a later gameweek.` : kind === 'lines' && G.finished ? 'These battles are over. The next ones appear here after the deadline, once every team is locked.' : '';
    if (ok) cv.toBlob(b => { blob = b; $('ushare').hidden = !canShare([asFile(b, file)]); }, 'image/png');
  };

  $('ukind').innerHTML = kinds.map(k => `<option value="${k[0]}">${k[1]}</option>`).join('');
  $('ugw').innerHTML = L.gws.map((G, i) => `<option value="${i}">Gameweek ${G.id}${G.finished ? '' : G.over ? ' (provisional)' : ' (in progress)'}</option>`).reverse().join('');
  // Start on the latest finished gameweek, which is the one to announce
  const last = L.gws.map(G => !!(G.finished || G.over)).lastIndexOf(true); $('ugw').value = Math.max(0, last);
  $('ugw').onchange = () => { draw(); showChanges(); };
  // This week's battles opens on the gameweek being played; everything else on the last finished one
  let kindWas = '';
  $('ukind').onchange = () => { const k = $('ukind').value; if (k === 'lines') $('ugw').value = L.gws.length - 1; else if (kindWas === 'lines') $('ugw').value = Math.max(0, last); kindWas = k; draw(); showChanges(); };
  $('usave').hidden = !!window.claude;     // Claude's preview blocks downloads; the GitHub page allows them
  const save = (b, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); };
  $('usave').onclick = () => { if (blob) save(blob, file); };
  $('ushare').onclick = () => navigator.share({ files: [asFile(blob, file)] }).catch(() => {});

  // Weekly pack: every image for one finished gameweek, made together
  let pack = [];
  $('upack').onclick = async () => {
    const g = +$('ugw').value, G = L.gws[g];
    $('pack').hidden = true;
    if (!G.finished && !G.over) { $('pmsg').textContent = `Gameweek ${G.id} still has matches to play. Refresh the scores after the last one, then try again.`; return; }
    $('pmsg').textContent = 'Making the images…'; $('upack').disabled = true;
    const list = packList(G);
    pack = [];
    for (const k of list) if (paint(k, g)) { const n = file, t = kinds.find(q => q[0] === k)[1], b = await new Promise(f => cv.toBlob(f, 'image/png')); pack.push({ n: `${pack.length + 1}-${n}`, t, b }); }
    draw();
    $('plist').replaceChildren(...pack.map(p => { const f = document.createElement('figure'), i = new Image(), c = document.createElement('figcaption'); i.src = URL.createObjectURL(p.b); i.alt = p.t; c.textContent = p.t; f.append(i, c); return f; }));
    $('pshare').hidden = !canShare(pack.map(p => asFile(p.b, p.n))); $('psave').hidden = !!window.claude;
    $('pmsg').textContent = `${pack.length} images ready for gameweek ${G.id}${prov ? ', marked Provisional' : ''}.${G.wait ? ` FPL has not added bonus points for ${G.wait} match${G.wait > 1 ? 'es' : ''} yet, so scores can still go up. Best to wait and refresh.` : ''}`; $('pack').hidden = false; $('upack').disabled = false;
  };
  $('pshare').onclick = () => navigator.share({ files: pack.map(p => asFile(p.b, p.n)) }).catch(() => {});
  $('psave').onclick = async () => { for (const p of pack) { save(p.b, p.n); await new Promise(f => setTimeout(f, 500)); } $('pmsg').textContent = 'Saved. If your browser asks to allow several downloads, choose Allow.'; };
  $('ucopy').onclick = () => navigator.clipboard.writeText(words).then(() => { $('umsg').textContent = 'Copied. Paste it into WhatsApp.'; }, () => { $('umsg').textContent = 'Your browser blocked copying. Use the image instead.'; });
  // Used by the Managers tab: makes one person's statement, then puts the Updates picture back
  const statement = (m, g) => new Promise(done => {
    person = m; paint('person', g);
    const text = words, name = `mymen-gw${L.gws[g].id}-statement-${M[m].name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    cv.toBlob(b => done({ blob: b, text, name, file: asFile(b, name), share: canShare([asFile(b, name)]) }), 'image/png'); draw();
  });
  draw(); showChanges();
  // The gold bar says straight away whether the newest gameweek changed after the provisional results
  const now = L.gws.length - 1, c = L.gws[now].finished ? changes(now) : null;
  if (c) $('fresh').textContent += c.same ? ' No change from the provisional results.' : ' Something changed since the provisional results: see the Updates tab.';
  const ready = Promise.all([400, 600, 800].map(w => document.fonts.load(`${w} 30px Archivo`))).then(draw, () => {});
  return { statement, save, ready };
}
