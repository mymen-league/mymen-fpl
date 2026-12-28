// Hall of Fame: the paid places in each past season, confirmed by the league.
// Each line is [name, team name that season, points]. Leave '' or 0 for anything not known.
// To add a season, copy one block, put it at the top and change the names.
const HISTORY = [
  { season: '2025/26', places: [['Olawale Akinyele', 'HoneyBadger', 2364], ['Oluwole Ogunjuyigbe', 'Renewed Fire FC', 2363], ['Adeleke Wellington', 'Team Sixteen', 2308], ['Olugbenga Ajayi', 'genetics', 2294], ['Adedolapo Wellington', 'THE BIANCONERI', 2287]] },
  { season: '2024/25', places: [['Azeez Busari', 'Zizou FC', 2578], ['Olawale Akinyele', 'phoenix', 2556], ['Adebowale Yusuff', 'Bhorwizzy', 2452], ['Tola Olukoya', 'winning11', 2431], ['Vincent Chuck', 'ChuckVincents FC', 2406]] },
  { season: '2023/24', places: [['Vincent Chuck', 'ChuckVincents FC', 2533], ['Olawale Akinyele', 'phoenix', 2501], ['Olugbenga Ajayi', 'genetics', 2477], ['Dayo Adeyemi', 'Fantasy FC', 2464], ['Azeez Busari', 'Zizou FC', 2447]] },
  { season: '2022/23', places: [['Bayo Adeyemo', 'BoyoFC', 0], ['Azeez Busari', 'Zizou FC', 2568], ['Gisanrin Olusegun', 'Pixton FC', 0], ['Olawale Akinyele', 'phoenix', 2508], ['Olugbenga Ajayi', 'genetics', 2471]] },
  { season: '2021/22', places: [['Vincent Chuck', 'ChuckVincents FC', 2541], ['Chukwuma Edozie', 'Largeman FC', 2422], ['Olawale Akinyele', 'phoenix', 2402], ['Bayo Adeyemo', 'BoyoFC', 0]] },
  { season: '2020/21', places: [['Azeez Busari', '', 2493], ['Lanre Afodunrinbi', '', 2449], ['Bayo Adeyemo', '', 0]] }];
const THIS_SEASON = '2026/27';

// Past seasons, plus this one by itself once gameweek 38 is final
function seasons(L, C) {
  if (C.done !== 38 || HISTORY[0].season === THIS_SEASON) return HISTORY;
  return [{ season: THIS_SEASON, places: C.overall.filter(o => o.pos <= 6).map(o => [L.managers[o.m].name, L.managers[o.m].team, o.s, o.pos]) }, ...HISTORY];
}
// Roll of honour: titles first, then more 2nd places, 3rd places and so on
function honours(list) {
  const by = {};
  for (const s of list) s.places.forEach(([name, , , pos], i) => {
    const h = by[name.toLowerCase()] ??= { name, at: [0, 0, 0, 0, 0, 0], total: 0 };
    h.at[(pos || i + 1) - 1]++; h.total++;
  });
  return Object.values(by).sort((a, b) => { for (let i = 0; i < 6; i++) if (a.at[i] !== b.at[i]) return b.at[i] - a.at[i]; return 0; });
}
if (typeof module !== 'undefined') module.exports = { HISTORY, seasons, honours };
