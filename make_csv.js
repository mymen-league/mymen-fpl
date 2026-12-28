// Writes site/winnings.csv, which the private Google Sheet reads.
// It uses the same rules as the page, so the two always agree.
const fs = require('fs'), path = require('path'), site = path.join(__dirname, 'site');
const { compute } = require(path.join(site, 'engine.js'));
const L = JSON.parse(fs.readFileSync(path.join(site, 'league.json'), 'utf8')), C = compute(L);
const cell = v => typeof v === 'number' ? Math.round(v * 100) / 100 : '"' + String(v).replace(/"/g, '""').replace(/^[=+\-@]/, "'$&") + '"';
const rows = C.money.map(q => [L.managers[q.m].id, L.managers[q.m].name, L.managers[q.m].team, q.war, q.glory, q.month, q.special, q.crown, q.total, C.done]);
rows.unshift(['FPL ID', 'Manager', 'Team', 'Weekly War', 'Gameweek Glory', 'Monthly Crown', 'Special awards', 'Crown Race', 'Total won', 'After gameweek']);
fs.writeFileSync(path.join(site, 'winnings.csv'), rows.map(r => r.map(cell).join(',')).join('\n') + '\n');
console.log('Saved winnings.csv for', rows.length - 1, 'managers');
