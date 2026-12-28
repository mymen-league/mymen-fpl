// MyMen FPL rules engine. Works out every table and prize from league.json.
// One manager's gameweek is stored as [gross, hitCost, captain, vice, chip, played].
const PRIZES = {
  crown: [['Champion',700000],['The Silver Crown',420000],['Bronze Glory',255000],['The Elite Four',180000],['Europa Place',145000],['Conference Place',110000]],
  month: [['The Monarch',10000],['The Heir',7000],['The Noble',4000]],
  glory: [['Pole Position',9000],['Front Runner',6000],['Podium',4000],['Top Gear',2000],['In The Mix',1000]],
  battle: 1000
};
const gross = r => r[0], net = r => r[0] - r[1];

// Returns {d, why}. d < 0 means manager a ranks above manager b in gameweek g.
function compare(L, g, a, b, pts) {
  const x = L.gws[g].r[a], y = L.gws[g].r[b];
  if (pts(x) !== pts(y)) return { d: pts(y) - pts(x), why: '' };
  const chip = r => r[4] ? 1 : 0;
  // Tie-breakers 1 to 5, in the order of the league notice
  const steps = [
    ['lower captain points', x[2], y[2], 1],
    ['fewer hits', x[1] / 4, y[1] / 4, 1],
    ['no chip used', chip(x), chip(y), 1],
    ['fewer players that played', x[5], y[5], 1],
    ['higher vice-captain points', x[3], y[3], -1]
  ];
  for (const [n, p, q, s] of steps) if (p !== q)
    return { d: (p - q) * s, why: n === 'no chip used' ? n : `${n} (${s * (p - q) < 0 ? p + ' v ' + q : q + ' v ' + p})` };
  // Tie-breaker 6: walk back through earlier gameweeks
  for (let k = g - 1; k >= 0; k--) {
    const p = pts(L.gws[k].r[a]), q = pts(L.gws[k].r[b]);
    if (p !== q) return { d: q - p, why: `higher points in gameweek ${L.gws[k].id} (${Math.max(p, q)} v ${Math.min(p, q)})` };
  }
  return { d: 0, why: 'level on every tie-breaker' };
}

// Ranks by score; managers level on score share the prizes for the places they fill.
function shareOut(scores, prizes) {
  const o = scores.map((s, m) => ({ m, s })).sort((a, b) => b.s - a.s);
  for (let i = 0; i < o.length;) {
    let j = i; while (j < o.length && o[j].s === o[i].s) j++;
    let pot = 0; for (let k = i; k < j; k++) pot += prizes[k] ? prizes[k][1] : 0;
    for (let k = i; k < j; k++) { o[k].pos = i + 1; o[k].tied = j - i > 1; o[k].prize = pot / (j - i); }
    i = j;
  }
  return o;
}

function compute(L) {
  const n = L.managers.length, all = [...Array(n).keys()];
  const done = L.gws.filter(g => g.finished).length;
  const cash = all.map(() => ({ war: 0, glory: 0, month: 0, special: 0, crown: 0 }));
  const wl = all.map(() => [0, 0]), podiums = all.map(() => 0);

  const weeks = L.gws.map((G, g) => {
    const battles = G.battles.map(([a, b]) => {
      const c = compare(L, g, a, b, net), w = c.d < 0 ? a : c.d > 0 ? b : null;
      if (G.finished) {
        if (w === null) { cash[a].war += PRIZES.battle / 2; cash[b].war += PRIZES.battle / 2; }
        else { cash[w].war += PRIZES.battle; wl[w][0]++; wl[w === a ? b : a][1]++; }
      }
      return { a, b, w, why: c.why };
    });
    const rank = [...all].sort((a, b) => compare(L, g, a, b, gross).d);
    const glory = PRIZES.glory.map(([name, prize], i) => {
      const m = rank[i], c = compare(L, g, m, rank[i + 1], gross);
      if (G.finished) { cash[m].glory += prize; podiums[m]++; }
      return { m, name, prize, why: c.why };
    });
    return { id: G.id, finished: G.finished, battles, glory };
  });

  // Season totals are net of transfer hits, as on the official FPL table
  const upTo = k => all.map(m => L.gws.slice(0, k).reduce((t, G) => t + net(G.r[m]), 0));
  // The table includes a gameweek in progress; money only counts finished ones
  const now = L.gws.length, totals = upTo(now), before = shareOut(upTo(Math.max(0, now - 1)), []);
  const over = done === 38;
  const overall = shareOut(totals, PRIZES.crown).map(o => ({ ...o,
    move: before.find(b => b.m === o.m).pos - o.pos,
    last: net(L.gws[now - 1].r[o.m]),
    hits: L.gws.slice(0, now).reduce((t, G) => t + G.r[o.m][1] / 4, 0),
    wl: wl[o.m] }));
  if (over) overall.forEach(o => cash[o.m].crown += o.prize);

  const months = L.months.map(([name, from, to]) => {
    const g = L.gws.filter(G => G.finished && G.id >= from && G.id <= to);
    const closed = done >= to;
    const rows = g.length ? shareOut(all.map(m => g.reduce((t, G) => t + net(G.r[m]), 0)), PRIZES.month) : [];
    if (closed) rows.forEach(r => cash[r.m].month += r.prize);
    return { name, from, to, closed, started: g.length > 0, rows };
  });

  // Special awards, as confirmed by the league
  const fin = L.gws.slice(0, done), best = (f, s) => all.map(m => fin.reduce((t, G) => f(t, G.r[m]), s));
  const special = [
    ['Podium Machine', 16000, 'Most top-five finishes in Gameweek Glory, each counting as 1', podiums, 38, 'finishes'],
    ['Halfway King', 14000, 'Leader of the overall table after gameweek 19', upTo(Math.min(done, 19)), 19, 'points'],
    ["Captain's Gambit", 12000, 'Most captain points over the season', best((t, r) => t + r[2], 0), 38, 'points'],
    ['Chip Commander', 10000, 'Most gross points in weeks a chip was played, Wildcard included', best((t, r) => t + (r[4] ? r[0] : 0), 0), 38, 'points'],
    ['The Haul of Fame', 8000, 'Highest gross score in a single gameweek', best((t, r) => Math.max(t, r[0]), 0), 38, 'points']
  ].map(([name, prize, rule, s, end, unit]) => {
    const rank = shareOut(s, [[name, prize]]), top = rank.filter(o => o.pos === 1);
    if (done >= end) top.forEach(o => cash[o.m].special += o.prize);
    return { name, prize, rule, unit, final: done >= end, end, top, rank };
  });

  const money = all.map(m => ({ m, ...cash[m], total: Object.values(cash[m]).reduce((a, b) => a + b, 0) })).sort((a, b) => b.total - a.total);
  return { done, now, weeks, overall, months, special, money };
}
if (typeof module !== 'undefined') module.exports = { compute, compare, net, gross, PRIZES };
