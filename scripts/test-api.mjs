// TheSportsDB ücretsiz erişim testi (herkese açık anahtar: 123)
const paths = ['search_all_leagues.php?c=Turkey&s=Soccer', 'eventsnextleague.php?id=4339', 'eventsseason.php?id=4339&s=2026-2027',
  ...[17, 18, 19, 20].map(r => `eventsround.php?id=4339&r=${r}&s=2026-2027`),
  'eventsround.php?id=4480&r=7&s=2026-2027', 'eventsround.php?id=4480&r=8&s=2026-2027', 'eventsround.php?id=4481&r=7&s=2026-2027', 'eventsnext.php?id=133807'];
for (const p of paths) {
  try {
    const r = await fetch('https://www.thesportsdb.com/api/v1/json/123/' + p);
    const j = JSON.parse(await r.text());
    const f = j.events || j.countries || j.countrys || [];
    console.log('\n==', p, r.status, 'adet:', f.length);
    if (p.startsWith('search')) console.log(JSON.stringify(f.map(x => [x.idLeague, x.strLeague])));
    else for (const x of f) console.log([x.strLeague, x.strTimestamp, x.strHomeTeam, x.strAwayTeam, x.intHomeScore, x.intAwayScore, x.strStatus].join(' | '));
  } catch (e) { console.log('\n==', p, 'HATA', e.message); }
  await new Promise(s => setTimeout(s, 2500));
}
