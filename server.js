const express = require('express'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const app = express();
require('./ads')(app);
app.set('trust proxy', 1);
let BASE = '';
app.use((req, res, next) => { BASE = (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, ''); next(); });
const PORT = process.env.PORT || 3000, SITE = 'ดูเมะอัพล่าสุด';
const PASS = process.env.ADMIN_PASSWORD;
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
if (!PASS) { console.error('ต้องตั้งค่า ADMIN_PASSWORD ก่อนเริ่มเซิร์ฟเวอร์'); process.exit(1); }

const GENRES = { 'sci-fi': 'อนิเมะไซไฟ', drama: 'อนิเมะดราม่า', adventure: 'อนิเมะผจญภัย', fantasy: 'อนิเมะแฟนตาซี', romance: 'อนิเมะโรแมนติก', action: 'อนิเมะแอคชั่น' };
const DAYS = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'];

/* ---------- storage (JSON file, atomic write) ---------- */
let db = { anime: [] };
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { /* first run */ }
function save() { const t = FILE + '.tmp'; fs.writeFileSync(t, JSON.stringify(db)); fs.renameSync(t, FILE); }

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
const hue = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const epLabel = a => a.episodes.length ? ` <small>(${a.episodes.length} ตอน)</small>` : '';

function card(a) {
  const h = hue(a.slug), poster = safeUrl(a.poster);
  return `<li><a class="card" href="/anime/${esc(a.slug)}" style="--a:hsl(${h} 55% 38%);--b:hsl(${(h + 40) % 360} 60% 22%)">
  <div class="ps">${poster ? `<img src="${esc(poster)}" alt="${esc(a.title)}" loading="lazy">` : esc([...a.title][0])}</div>
  <div class="t">${esc(a.title)}${epLabel(a)}</div></a></li>`;
}
const grid = list => list.length ? `<ul class="grid">${list.map(card).join('')}</ul>` : '<p class="muted">ยังไม่มีเรื่อง</p>';
const latest = () => [...db.anime].sort((x, y) => y.updatedAt - x.updatedAt);

function page({ title, desc, body, scripts }) {
  const t = title ? `${title} | ${SITE}` : `ดูอนิเมะจีนซับไทย อัปเดตตอนใหม่ | ${SITE}`;
  return `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(t)}</title><meta name="description" content="${esc(desc || `ดูอนิเมะจีนซับไทย อัปเดตตอนใหม่ ตารางฉายล่าสุด บน ${SITE}`)}">
<meta name="theme-color" content="#c0392b"><meta property="og:site_name" content="${SITE}"><meta property="og:title" content="${esc(t)}"><meta property="og:locale" content="th_TH"><meta property="og:type" content="website"><meta property="og:image" content="${BASE}/cover.jpg"><meta property="og:image:width" content="970"><meta property="og:image:height" content="520"><meta property="og:image:alt" content="${SITE} รวมอนิเมะใหม่ อัปเดตทุกวัน"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${BASE}/cover.jpg">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/style.css"><style>img{max-width:100%}body{overflow-x:hidden}
.hd{position:static}
.hd .wrap{display:block;min-height:0;padding-top:6px;padding-bottom:14px}
.hd .nav{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}
.hd .nav a{text-align:center;padding:10px 4px;font-size:.92rem;line-height:1.35;display:flex;align-items:center;justify-content:center}
.hd .hrow{display:flex;align-items:flex-start;gap:14px}
.hd .logo{flex:0 0 auto;display:block;line-height:0}
.hd .logo img{display:block;width:100px;height:100px;border-radius:10px;object-fit:cover}
.hd .logo-t{display:none;line-height:1.3;font-size:1.3rem;font-weight:700}
.hd .sr{flex:1;min-width:0}.hd .sr input{flex:1;min-width:0;height:40px}.hd .sr button{height:40px}
@media(min-width:769px){.hd .logo img{width:120px;height:120px}.hd .nav a{font-size:1rem}}</style></head><body>
<div class="top"><div class="wrap"><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Service</a><a href="/contact">Contact</a></div></div>
<header class="hd"><div class="wrap">
<nav class="nav" aria-label="เมนูหลัก"><a href="/donghua">ดงฮวาซับไทย</a><a href="/anime-chinese-subthai">อนิเมะจีนซับไทย</a><a href="/anime-chinese-new">อนิเมะจีนมาใหม่</a><a href="/schedule">ตารางฉายอนิเมะจีน</a></nav>
<div class="hrow"><a class="logo" href="/"><img src="/logo.png" width="100" height="100" alt="${SITE}" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><span class="logo-t">${SITE}</span></a>
<form class="sr" action="/search" role="search"><input name="q" type="search" placeholder="ค้นหาอนิเมะ..." aria-label="ค้นหาอนิเมะ"><button>ค้นหา</button></form></div></div></header>
<main class="wrap">${body}</main>
<footer class="ft"><div class="wrap"><div>© ${SITE}</div><nav><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Service</a><a href="/contact">Contact</a></nav></div></footer>${scripts || ''}<script src="/nav.js" defer></script></body></html>`;
}
const listPage = (title, intro, list) => page({ title, body: `<section class="hero"><h1>${esc(title)}</h1>${intro ? `<p>${esc(intro)}</p>` : ''}</section><section class="blk">${grid(list)}</section>` });

const isHls = u => /\.m3u8(\?|#|$)/i.test(u), isFile = u => /\.(mp4|webm|ogg)(\?|#|$)/i.test(u);
function playerHtml(a, cur, src) {
  if (!isHls(src) && !isFile(src)) return `<iframe class="player" src="${esc(src)}" allowfullscreen referrerpolicy="no-referrer"></iframe>`;
  const next = a.episodes.filter(e => e.n > cur.n).sort((x, y) => x.n - y.n)[0];
  return `<div class="vp" tabindex="0" data-src="${esc(src)}" data-type="${isHls(src) ? 'hls' : 'file'}" data-key="${esc(a.slug)}-${esc(cur.n)}"${next ? ` data-next="/anime/${esc(a.slug)}?ep=${esc(next.n)}"` : ''}><video playsinline preload="metadata"></video></div>`;
}
const playerScripts = src => !src || !(isHls(src) || isFile(src)) ? '' :
  (isHls(src) ? '<script src="https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js"></script>' : '') + '<script src="/player.js" defer></script>';

/* ---------- public routes ---------- */
app.use(express.json({ limit: '1mb' }));
/* ไฟล์หน้าเว็บ: หาใน public/ ก่อน ถ้าไม่มีใช้ไฟล์ที่ root (รองรับทั้งสองแบบ) — ไม่เปิดเผย server.js */
const asset = n => [path.join(__dirname, 'public', n), path.join(__dirname, n)].find(f => fs.existsSync(f));
app.get(['/style.css', '/player.js', '/cover.jpg', '/nav.js', '/logo.png'], (req, res) => { const f = asset(path.basename(req.path)); f ? res.sendFile(f) : res.status(404).end(); });
app.get('/googlec168d5bea9e897b0.html', (q, r) => r.type('html').send('google-site-verification: googlec168d5bea9e897b0.html'));

app.get('/', (req, res) => res.send(page({ body: `
<img class="cover" src="/cover.jpg" width="970" height="520" style="display:block;width:100%;max-width:100%;height:auto;border-radius:12px;margin-top:20px" alt="${SITE} รวมอนิเมะใหม่ อัปเดตทุกวัน">
<section class="hero"><h1>ดูอนิเมะจีนซับไทย อัปเดตตอนใหม่ ตารางฉายล่าสุด และรวมดงฮวาแนะนำ</h1>
<p>${SITE} รวมดงฮวาซับไทย เรื่องใหม่ เรื่องกำลังฉาย เรื่องจบแล้ว และตอนล่าสุดไว้ในที่เดียว</p></section>
<section class="blk"><h2>หมวดหมู่อนิเมะจีน</h2><ul class="chips">${Object.entries(GENRES).map(([k, v]) => `<li><a href="/genre/${k}">${v}</a></li>`).join('')}</ul></section>
<section class="blk"><h2>รายการแนะนำ</h2>${grid(latest().filter(a => a.featured).concat(latest().filter(a => !a.featured)).slice(0, 48))}</section>` })));

app.get('/donghua', (q, r) => r.send(listPage('ดงฮวาซับไทย', 'รวมดงฮวาซับไทยทั้งหมด', latest())));
app.get('/anime-chinese-subthai', (q, r) => r.send(listPage('อนิเมะจีนซับไทย', 'อนิเมะจีนซับไทยทุกเรื่อง', latest())));
app.get('/anime-chinese-new', (q, r) => r.send(listPage('อนิเมะจีนมาใหม่', 'เรื่องที่เพิ่งเพิ่มเข้ามาล่าสุด', [...db.anime].sort((x, y) => y.createdAt - x.createdAt).slice(0, 24))));
app.get('/genre/:g', (req, res) => {
  const name = GENRES[req.params.g]; if (!name) return res.status(404).send(page({ title: 'ไม่พบหมวดหมู่', body: '<div class="txt"><h1>ไม่พบหมวดหมู่นี้</h1></div>' }));
  res.send(listPage(name, '', latest().filter(a => a.genres.includes(req.params.g))));
});
app.get('/search', (req, res) => {
  const raw = String(req.query.q || '').trim(), q = raw.toLowerCase();
  const found = q ? latest().filter(a => a.title.toLowerCase().includes(q) || a.slug.includes(q)) : [];
  res.send(page({ title: q ? `ผลการค้นหา: ${raw}` : 'ค้นหา', body: `<section class="hero"><h1>ค้นหาอนิเมะ</h1>
<form class="sr" action="/search" role="search" style="margin-top:14px;max-width:560px"><input name="q" type="search" value="${esc(raw)}" placeholder="พิมพ์ชื่ออนิเมะ..." aria-label="ค้นหาอนิเมะ" ${raw ? '' : 'autofocus'} style="flex:1;min-width:0;padding:12px 14px;border:1px solid var(--ln);background:var(--sf);color:var(--tx)"><button>ค้นหา</button></form></section>
<section class="blk">${q ? (found.length ? grid(found) : '<p class="muted">ไม่พบเรื่องที่ค้นหา ลองพิมพ์คำอื่น</p>') : '<p class="muted">พิมพ์ชื่อเรื่องที่ต้องการ</p>'}</section>` }));
});
app.get('/schedule', (req, res) => {
  const rows = DAYS.map((d, i) => {
    const l = db.anime.filter(a => a.status === 'ongoing' && String(a.day) === String(i));
    return l.length ? `<div class="day"><h3>${d}</h3>${grid(l)}</div>` : '';
  }).join('') || '<p class="muted">ยังไม่มีตารางฉาย</p>';
  res.send(page({ title: 'ตารางฉายอนิเมะจีน', body: `<section class="hero"><h1>ตารางฉายอนิเมะจีน</h1></section><section class="blk">${rows}</section>` }));
});
app.get('/anime/:slug', (req, res) => {
  const a = db.anime.find(x => x.slug === req.params.slug);
  if (!a) return res.status(404).send(page({ title: 'ไม่พบเรื่อง', body: '<div class="txt"><h1>ไม่พบเรื่องนี้</h1></div>' }));
  const cur = a.episodes.find(e => String(e.n) === String(req.query.ep)) || null;
  const h = hue(a.slug), poster = safeUrl(a.poster), src = cur && safeUrl(cur.url);
  res.send(page({ title: a.title, desc: a.desc, body: `<section class="det">
<div class="ps" style="--a:hsl(${h} 55% 38%);--b:hsl(${(h + 40) % 360} 60% 22%)">${poster ? `<img src="${esc(poster)}" alt="${esc(a.title)}">` : esc([...a.title][0])}</div>
<div><h1>${esc(a.title)}</h1>
<p><span class="badge">${a.status === 'completed' ? 'จบแล้ว' : 'กำลังฉาย'}</span>${a.genres.map(g => `<a class="badge" href="/genre/${esc(g)}">${esc(GENRES[g] || g)}</a>`).join('')}</p>
<p class="muted" style="margin-top:10px">${esc(a.desc)}</p>
${src ? playerHtml(a, cur, src) : ''}
<h2 style="margin-top:14px">ตอนทั้งหมด</h2>
<ul class="eps">${a.episodes.length ? [...a.episodes].sort((x, y) => y.n - x.n).map(e => `<li><a class="${cur && cur.n === e.n ? 'on' : ''}" href="/anime/${esc(a.slug)}?ep=${esc(e.n)}" title="${esc(e.title)}">${esc(e.n)}</a></li>`).join('') : '<li class="muted">ยังไม่มีตอน</li>'}</ul></div></section>`, scripts: playerScripts(src) }));
});
const text = (t, b) => (q, r) => r.send(page({ title: t, body: `<div class="txt"><h1>${t}</h1><p style="margin-top:12px">${b}</p></div>` }));
app.get('/privacy', text('Privacy Policy', 'เว็บไซต์นี้ไม่มีระบบสมาชิกและไม่เก็บข้อมูลส่วนบุคคลของผู้เข้าชม (แก้ข้อความนี้ใน server.js)'));
app.get('/terms', text('Terms of Service', 'โปรดแก้ไขข้อกำหนดการใช้งานในไฟล์ server.js ให้ตรงกับเว็บของคุณ'));
app.get('/contact', text('Contact', 'ติดต่อผู้ดูแลเว็บ: โปรดใส่ช่องทางติดต่อของคุณใน server.js'));
app.get('/admin', (q, r) => { const f = asset('admin.html'); f ? r.sendFile(f) : r.status(404).send('ไม่พบ admin.html'); });

/* ---------- admin auth (รหัสผ่านเดียว ไม่ใช่ระบบสมาชิก) ---------- */
const sign = v => crypto.createHmac('sha256', SECRET).update(v).digest('hex');
const eq = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const fails = new Map();
function authed(req) {
  const m = /(?:^|; )adm=(\d+)\.([a-f0-9]+)/.exec(req.headers.cookie || '');
  return !!m && Number(m[1]) > Date.now() && eq(m[2], sign(m[1]));
}
const guard = (req, res, next) => authed(req) ? next() : res.status(401).json({ error: 'ยังไม่ได้เข้าสู่ระบบ' });
app.post('/api/login', (req, res) => {
  const ip = req.ip, f = fails.get(ip) || { n: 0, t: 0 };
  if (f.n >= 5 && Date.now() - f.t < 15 * 60e3) return res.status(429).json({ error: 'ลองผิดหลายครั้ง รอ 15 นาที' });
  if (!eq(sign(String(req.body.password || '')), sign(PASS))) { fails.set(ip, { n: f.n + 1, t: Date.now() }); return res.status(401).json({ error: 'รหัสผ่านไม่ถูกต้อง' }); }
  fails.delete(ip);
  const exp = String(Date.now() + 7 * 864e5);
  res.setHeader('Set-Cookie', `adm=${exp}.${sign(exp)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
  res.json({ ok: true });
});
app.post('/api/logout', (q, res) => { res.setHeader('Set-Cookie', 'adm=; Path=/; Max-Age=0'); res.json({ ok: true }); });
app.get('/api/me', (req, res) => res.json({ authed: authed(req) }));

/* ---------- admin API: จัดการเรื่อง/ตอน/ตารางฉาย ---------- */
app.get('/api/anime', guard, (q, res) => res.json(latest()));
app.post('/api/anime', guard, (req, res) => {
  const b = req.body, slug = String(b.slug || '').trim().toLowerCase();
  if (!String(b.title || '').trim()) return res.status(400).json({ error: 'ต้องใส่ชื่อเรื่อง' });
  if (!/^[a-z0-9-]+$/.test(slug)) return res.status(400).json({ error: 'slug ใช้ได้เฉพาะ a-z 0-9 และ -' });
  const dup = db.anime.find(x => x.slug === slug && x.id !== b.id);
  if (dup) return res.status(400).json({ error: 'slug นี้ถูกใช้แล้ว' });
  const episodes = (Array.isArray(b.episodes) ? b.episodes : []).map(e => ({ n: Number(e.n), title: String(e.title || '').slice(0, 200), url: String(e.url || '') })).filter(e => e.n > 0);
  const rec = {
    title: String(b.title).trim().slice(0, 200), slug, poster: String(b.poster || ''), desc: String(b.desc || '').slice(0, 3000),
    genres: (b.genres || []).filter(g => GENRES[g]), status: b.status === 'completed' ? 'completed' : 'ongoing',
    day: b.day === '' || b.day == null ? '' : Number(b.day), featured: !!b.featured, episodes, updatedAt: Date.now()
  };
  const i = db.anime.findIndex(x => x.id === b.id);
  if (i >= 0) db.anime[i] = { ...db.anime[i], ...rec }; else db.anime.push({ id: crypto.randomUUID(), createdAt: Date.now(), ...rec });
  save(); res.json({ ok: true });
});
app.delete('/api/anime/:id', guard, (req, res) => { db.anime = db.anime.filter(x => x.id !== req.params.id); save(); res.json({ ok: true }); });
app.get('/api/meta', guard, (q, res) => res.json({ genres: GENRES, days: DAYS }));
app.get('/api/export', guard, (q, res) => res.json(db));
app.post('/api/import', guard, (req, res) => {
  if (!req.body || !Array.isArray(req.body.anime)) return res.status(400).json({ error: 'ไฟล์ไม่ถูกต้อง' });
  db = { anime: req.body.anime }; save(); res.json({ ok: true });
});

app.use((q, res) => res.status(404).send(page({ title: '404', body: '<div class="txt"><h1>ไม่พบหน้านี้</h1></div>' })));
app.listen(PORT, () => console.log(`${SITE} รันที่พอร์ต ${PORT}`));
