// API-Football erişim testi. Anahtarı asla yazdırmaz.
const key = process.env.API_FOOTBALL_KEY?.trim();
if (!key) { console.log('ANAHTAR YOK'); process.exit(1); }
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const paths = ['status', 'leagues?id=203&current=true', 'fixtures?league=203&season=2026',
  ...[0, 1, 2, 7].map(n => `fixtures?date=${day(n)}`)];
for (const p of paths) {
  const r = await fetch('https://v3.football.api-sports.io/' + p, { headers: { 'x-apisports-key': key } });
  const j = await r.json();
  console.log('\n==', p, r.status, 'sonuç:', j.results, 'hata:', JSON.stringify(j.errors));
  if (p === 'status') console.log(JSON.stringify({ plan: j.response?.subscription?.plan, requests: j.response?.requests }));
  else if (p.startsWith('leagues')) console.log(JSON.stringify(j.response?.[0]?.seasons));
  else {
    const f = j.response || [];
    const tr = f.filter(x => x.league.country === 'Turkey');
    console.log('Türkiye maçları:', tr.length, JSON.stringify(tr.slice(-3).map(x => [x.fixture.date, x.league.name, x.teams.home.name, x.teams.away.name])));
  }
  await new Promise(s => setTimeout(s, 7000));
}
