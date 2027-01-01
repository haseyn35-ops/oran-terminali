import fs from 'node:fs';
const URL_ = 'https://sportsbookv2.iddaa.com/sportsbook/events?st=1';
const r = await fetch(URL_, { signal: AbortSignal.timeout(60000) });
if (!r.ok) throw new Error('Durum kodu ' + r.status);
const events = (await r.json())?.data?.events;
if (!events?.length) throw new Error('Bülten boş ya da yapı değişmiş');

const eski = fs.existsSync('veri.json') ? JSON.parse(fs.readFileSync('veri.json')) : { maclar: {} };
const now = Math.floor(Date.now() / 1000);
const maclar = {};

function oranlar(e) {
  const o = {};
  for (const m of e.m) {
    let ad = null;
    if (m.t === 1 && m.st === 1) ad = 'MS';
    else if (m.st === 101 && m.sov === '2.5') ad = '2.5';
    else if (m.st === 89) ad = 'KG';
    if (ad) for (const s of m.o) o[ad + ' ' + s.n] = s.odd;
  }
  return o;
}

for (const e of events) {
  if (e.d <= now) continue;
  const o = oranlar(e);
  if (!Object.keys(o).length) continue;
  const acilis = { ...o, ...(eski.maclar[e.i]?.acilis || {}) };
  maclar[e.i] = { ev: e.hn, dep: e.an, d: e.d, lig: e.ci, acilis, son: o };
}

// Başlayan maçların son görülen oranlarını arşive yaz
fs.mkdirSync('arsiv', { recursive: true });
for (const [id, m] of Object.entries(eski.maclar)) {
  if (m.d > now) continue;
  const ay = new Date(m.d * 1000).toISOString().slice(0, 7);
  fs.appendFileSync(`arsiv/${ay}.jsonl`, JSON.stringify({ id, ...m }) + '\n');
}

fs.writeFileSync('veri.json', JSON.stringify({ zaman: now, maclar }));
console.log('Maç sayısı:', Object.keys(maclar).length);
