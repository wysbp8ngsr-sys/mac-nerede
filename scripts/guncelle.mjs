// Fikstürü ücretsiz kaynaklardan çeker. Tamamı veri/tum.json'da saklanır, sitenin okuduğu kısım site/data.json'a yazılır.
// Ana kaynak: TheSportsDB. Türkiye Kupası ve hızlı skor: API-Football (yalnızca dün, bugün, yarın).
import { readFileSync, writeFileSync } from 'node:fs';
const FILE = new URL('../site/data.json', import.meta.url), ALL = new URL('../veri/tum.json', import.meta.url), H = 36e5, now = Date.now();
const wait = ms => new Promise(r => setTimeout(r, ms));
let old = { matches: [], full: 0 };
try { old = JSON.parse(readFileSync(ALL, 'utf8')); } catch { try { old = { ...JSON.parse(readFileSync(FILE, 'utf8')), full: 0 }; } catch {} }

const d = new Date(now + 3 * H), y0 = d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1, season = `${y0}-${y0 + 1}`;
const seq = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), KO = [16, 32, 125, 150, 160, 200];
const LIG = { sl: [4339, seq(1, 34)], cl: [4480, [...seq(1, 8), ...KO]], el: [4481, [...seq(1, 8), ...KO]], ko: [5071, [...seq(1, 6), ...KO]],
  pl: [4328, seq(1, 38)], ll: [4335, seq(1, 38)], sa: [4332, seq(1, 38)], bl: [4331, seq(1, 34)], l1: [4334, seq(1, 34)] };
const DIS = ['pl', 'll', 'sa', 'bl', 'l1'];
const keep = old.season === season ? old.matches : [];
const full = old.season !== season || now - old.full > 20 * H;

const status = e => /^(FT|AET|PEN|AP)$|finished/i.test(e.strStatus || '') ? 'ft' : e.strPostponed === 'yes' || /PST|postponed|CANC|ABD/i.test(e.strStatus || '') ? 'pp' : /^(NS|TBD|)$|not started/i.test(e.strStatus || '') ? 'ns' : 'live';
const num = x => x === null || x === undefined || x === '' ? null : Number(x);
const map = new Map(keep.map(m => [m.id, m]));
let ok = 0, fail = 0;
for (const [l, [id, rounds]] of Object.entries(LIG)) for (const r of rounds) {
  const near = keep.some(m => m.l === l && m.r === r && Math.abs(m.at - now) < 48 * H);
  const own = keep.filter(m => m.l === l && m.r === r);
  const past = own.length && own.every(m => m.st === 'ft' && now - m.at > 72 * H);
  // Yurt dışı liglerin uzak haftalarını haftada bir yenilemek yeter.
  const far = DIS.includes(l) && own.length && own.every(m => m.at - now > 30 * 24 * H) && d.getUTCDay() !== 1;
  if (past || (own.length && !full && !near) || (own.length && far) || (!own.length && !full && !DIS.includes(l))) continue;
  try {
    const url = `https://www.thesportsdb.com/api/v1/json/123/eventsround.php?id=${id}&r=${r}&s=${season}`;
    let res = await fetch(url);
    // Sınır aşılırsa kaynağın istediği gibi bir dakikadan fazla bekle.
    for (let i = 0; res.status === 429 && i < 2; i++) { await wait(70000); res = await fetch(url); }
    if (!res.ok) throw new Error(res.status);
    const ev = (await res.json()).events || []; ok++;
    const at = e => Date.parse(e.strTimestamp + 'Z');
    // Lig yönetimi saatleri açıklamadan önce tüm hafta aynı saatte görünür.
    const tbc = l === 'sl' && ev.length > 7 && new Set(ev.map(at)).size === 1 && at(ev[0]) - now > 10 * 24 * H;
    if (ev.length) for (const [k, m] of map) if (m.l === l && m.r === r) map.delete(k);
    for (const e of ev) if (at(e)) map.set('t' + e.idEvent, { id: 't' + e.idEvent, l, r, at: at(e), h: e.strHomeTeam, a: e.strAwayTeam, s: [num(e.intHomeScore), num(e.intAwayScore)], st: status(e), ...(tbc && { tbc: 1 }) });
  } catch (e) { fail++; console.log('Alınamadı', l, r, e.message); }
  await wait(5000);
}
// Avrupa ve Konferans Ligi'nde yalnızca Süper Lig takımlarının maçları kalsın.
const tr = new Set([...map.values()].filter(m => m.l === 'sl').flatMap(m => [m.h, m.a]));
for (const [k, m] of map) if (/^(el|ko)$/.test(m.l) && !tr.has(m.h) && !tr.has(m.a)) map.delete(k);

const norm = s => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(fk|sk|as|istanbul)\b|[^a-z]/g, '');
const names = new Map([...tr].map(n => [norm(n), n]));
const key = process.env.API_FOOTBALL_KEY?.trim(), AF = { 203: 'sl', 2: 'cl', 3: 'el', 848: 'ko', 206: 'tk' };
if (key) for (const n of [-1, 0, 1]) try {
  const day = new Date(now + n * 24 * H).toISOString().slice(0, 10);
  const j = await (await fetch('https://v3.football.api-sports.io/fixtures?date=' + day, { headers: { 'x-apisports-key': key } })).json();
  if (j.errors && Object.keys(j.errors).length) throw new Error(JSON.stringify(j.errors));
  for (const x of j.response) {
    const l = AF[x.league.id]; if (!l) continue;
    const c = x.fixture.status.short, st = /^(FT|AET|PEN)$/.test(c) ? 'ft' : /^(NS|TBD)$/.test(c) ? 'ns' : /PST|CANC|ABD/.test(c) ? 'pp' : 'live';
    const h = names.get(norm(x.teams.home.name)) || x.teams.home.name, a = names.get(norm(x.teams.away.name)) || x.teams.away.name, at = Date.parse(x.fixture.date), s = [x.goals.home, x.goals.away];
    if (l === 'tk') map.set('a' + x.fixture.id, { id: 'a' + x.fixture.id, l, r: 0, at, h, a, s, st, ...(c === 'TBD' && { tbc: 1 }) });
    else { const m = [...map.values()].find(m => m.l === l && Math.abs(m.at - at) < 36 * H && (tr.has(h) ? m.h === h : tr.has(a) && m.a === a)); if (m) { Object.assign(m, { at, s, st }); if (c !== 'TBD') delete m.tbc; } }
  }
  await wait(6500);
} catch (e) { console.log('API-Football', e.message); }

const matches = [...map.values()].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
console.log({ season, full, ok, fail, toplam: matches.length, ...Object.fromEntries([...Object.keys(LIG), 'tk'].map(l => [l, matches.filter(m => m.l === l).length])) });
if (!matches.length || (full && !ok)) { console.log('Veri gelmedi, eski dosya korunuyor.'); process.exit(1); }
const lines = o => JSON.stringify(o).replace(/\{"id"/g, '\n{"id"');
writeFileSync(ALL, lines({ season, updated: now, full: full && !fail ? now : old.full || 0, matches }));
// Yurt dışı ligler: puan durumu burada hesaplanır, siteye yalnızca yakın tarihli maçlar gider.
const tables = {};
for (const l of DIS) {
  const R = {};
  for (const m of matches) if (m.l === l && m.st === 'ft' && m.s[0] !== null) [[m.h, 0], [m.a, 1]].forEach(([k, i]) => {
    const t = R[k] ??= { k, o: 0, g: 0, b: 0, m: 0, at: 0, av: 0, p: 0, f: [] }, x = m.s[i] - m.s[1 - i];
    t.o++; t.at += m.s[i]; t.av += x; x > 0 ? (t.g++, t.p += 3) : x ? t.m++ : (t.b++, t.p++); t.f.push(x > 0 ? 'G' : x ? 'M' : 'B');
  });
  tables[l] = Object.values(R).map(t => ({ ...t, f: t.f.slice(-5).join('') })).sort((a, b) => b.p - a.p || b.av - a.av || b.at - a.at);
}
const near = m => !DIS.includes(m.l) || (m.at > now - 8 * 24 * H && m.at < now + 35 * 24 * H);
writeFileSync(FILE, lines({ season, updated: now, tables, matches: matches.filter(near) }));
