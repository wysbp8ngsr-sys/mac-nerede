// Her takım için arama motorlarının okuyabileceği ayrı sayfa, site haritası ve robots.txt üretir.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const SITE = process.env.SITE_URL || 'https://wysbp8ngsr-sys.github.io/mac-nerede/'; // alan adı alınınca değişecek
const dir = new URL('../site/', import.meta.url), html = readFileSync(new URL('index.html', dir), 'utf8');
const { matches, updated } = JSON.parse(readFileSync(new URL('data.json', dir), 'utf8'));
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const slug = k => k.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '-');
const KANAL = { sl: 'Süper Lig, beIN Sports', cl: 'Şampiyonlar Ligi, TRT / tabii', el: 'Avrupa Ligi, TRT / tabii', ko: 'Konferans Ligi, TRT / tabii', tk: 'Türkiye Kupası, ATV / A Spor' };
const when = m => new Date(m.at).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric', ...(m.tbc ? {} : { hour: '2-digit', minute: '2-digit' }) });
const teams = [...new Set(matches.filter(m => m.l === 'sl').flatMap(m => [m.h, m.a]))].sort((a, b) => a.localeCompare(b, 'tr'));
const swap = (s, re, v) => { if (!re.test(s)) throw new Error('Bulunamadı: ' + re); return s.replace(re, () => v); };
const nav = teams.map(k => `<a href="takim/${slug(k)}/">${esc(k)}</a>`).join('');
for (const k of teams) {
  const all = matches.filter(m => m.h === k || m.a === k), next = all.filter(m => m.st === 'ns' && m.at > Date.now()), done = all.filter(m => m.st === 'ft').reverse();
  const n = next[0], title = `${k} maçları: saat kaçta, hangi kanalda? | Maç Nerede`;
  const desc = n ? `${k} sıradaki maçı: ${n.h} - ${n.a}, ${when(n)}, ${KANAL[n.l]}. Tüm fikstür, sonuçlar ve lig sırası.` : `${k} fikstürü, sonuçları ve lig sırası.`;
  const body = `<div class="band"><h1>${esc(k)} maçları</h1><h2>Kalan maçlar</h2><ul>${next.map(m => `<li>${esc(m.h)} - ${esc(m.a)}, ${when(m)}, ${KANAL[m.l]}</li>`).join('')}</ul><h2>Sonuçlar</h2><ul>${done.map(m => `<li>${esc(m.h)} ${m.s[0]}-${m.s[1]} ${esc(m.a)}</li>`).join('')}</ul></div>`;
  let s = swap(html, /<title>.*?<\/title>/, `<base href="../../"><title>${esc(title)}</title><link rel="canonical" href="${SITE}takim/${slug(k)}/">`);
  s = swap(s, /(?<=<meta name="description" content=")[^"]*/, esc(desc));
  s = swap(s, /(?<=<meta property="og:title" content=")[^"]*/, esc(title));
  s = swap(s, /(?<=<meta property="og:description" content=")[^"]*/, esc(desc));
  s = swap(s, /<\/head><body>/, `</head><body class="team" data-takim="${slug(k)}">`);
  s = swap(s, /<!--TAKIM-->/, body); s = swap(s, /<!--TAKIMLAR-->/, nav);
  const d = new URL(`takim/${slug(k)}/`, dir); mkdirSync(d, { recursive: true }); writeFileSync(new URL('index.html', d), s);
}
const day = new Date(updated).toISOString().slice(0, 10);
writeFileSync(new URL('sitemap.xml', dir), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...teams.map(k => `takim/${slug(k)}/`)].map(u => `<url><loc>${SITE}${u}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(new URL('robots.txt', dir), `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
console.log(teams.length, 'takım sayfası hazır');
