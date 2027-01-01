# Maç Nerede

Süper Lig ve Türk takımlarının Avrupa maçları: saat kaçta, hangi kanalda.

- `site/`: yayınlanan site
- `scripts/guncelle.mjs`: fikstürü çeker, `site/data.json` dosyasına yazar
- `scripts/sayfalar.mjs`: her takım için Google'ın okuyabileceği ayrı sayfa ve site haritası üretir. Alan adı alınınca içindeki `SITE` değişir
- `.github/workflows/guncelle.yml`: her saat çalışır, veriyi günceller ve siteyi yayınlar
- Yayıncılar `site/index.html` içindeki `L` ve `CH` listelerinde. Yayın hakları değişince oradan güncellenir.

`API_FOOTBALL_KEY` depo ayarlarında gizli anahtar olarak durur.
