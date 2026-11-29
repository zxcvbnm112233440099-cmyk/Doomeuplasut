// ads.js — วางไว้โฟลเดอร์เดียวกับ server.js
// ใช้งาน: ใน server.js เพิ่มบรรทัด  require('./ads')(app);  ต่อจาก  const app = express();

/* ---------- ใส่โฆษณาตรงนี้ ----------
   แบนเนอร์: ใส่ img (ลิงก์รูป) + url (ลิงก์ปลายทาง)
   โค้ดจากเครือข่ายโฆษณา: วางใน code
   ช่องที่ว่างจะแสดงกรอบเทาบอกขนาด */
const ADS = {
  top:    { img: '', url: '', code: '' },   // 728x90   บนสุด
  mobile: { img: '', url: '', code: '' },   // 320x100  เฉพาะมือถือ
  hero:   { img: '', url: '', code: '' },   // 468x60   ใต้หัวข้อหน้า
  feed1:  { img: '', url: '', code: '' },   // 300x250  แทรกหลังการ์ดที่ 4
  feed2:  { img: '', url: '', code: '' },   // 728x90   แทรกหลังการ์ดที่ 8
  feed3:  { img: '', url: '', code: '' },   // 300x250  แทรกหลังการ์ดที่ 14
  player: { img: '', url: '', code: '' },   // 970x90   ใต้เพลเยอร์
  eps:    { img: '', url: '', code: '' },   // 468x60   ใต้รายการตอน
  rail:   { img: '', url: '', code: '' },   // 160x600  แถบข้าง (จอกว้างเท่านั้น)
  footer: { img: '', url: '', code: '' }    // 728x90   ก่อนท้ายหน้า
};

const CSS = `
.ad{display:flex;align-items:center;justify-content:center;margin:16px auto;max-width:100%;
background:var(--sf,#f0f0f0);border:1px dashed var(--ln,#bbb);color:var(--tx,#888);opacity:.95;
font-size:12px;overflow:hidden;position:relative}
.ad::before{content:"โฆษณา";position:absolute;top:2px;left:6px;font-size:10px;opacity:.7}
.ad img{max-width:100%;height:auto;display:block}
.ad-li{list-style:none;grid-column:1/-1;display:flex;justify-content:center}
.ad-728x90{width:728px;height:90px}.ad-970x90{width:970px;height:90px}
.ad-468x60{width:468px;height:60px}.ad-300x250{width:300px;height:250px}
.ad-160x600{width:160px;height:600px}
.ad-320x100{width:320px;height:100px;display:none}
.ad-rail{display:none}
@media(min-width:1600px){.ad-rail{display:flex;position:fixed;left:12px;top:140px;margin:0}}
@media(max-width:768px){
.ad-728x90,.ad-970x90,.ad-468x60{width:100%;height:auto;min-height:60px}
.ad-320x100{display:flex}}
`;

/* โค้ดฝั่งเบราว์เซอร์ (ถูกแปลงเป็นข้อความแล้วฝังท้ายหน้า) */
function clientAds(ADS) {
  if (window.__adsDone) return;
  window.__adsDone = 1;
  var SLOTS = [
    { id: 'top',    size: '728x90',  sel: 'header.hd',      where: 'before' },
    { id: 'mobile', size: '320x100', sel: 'main',           where: 'prepend' },
    { id: 'hero',   size: '468x60',  sel: '.hero',          where: 'after' },
    { id: 'feed1',  size: '300x250', sel: 'ul.grid > li',   where: 'after', nth: 4 },
    { id: 'feed2',  size: '728x90',  sel: 'ul.grid > li',   where: 'after', nth: 8 },
    { id: 'feed3',  size: '300x250', sel: 'ul.grid > li',   where: 'after', nth: 14 },
    { id: 'player', size: '970x90',  sel: '.player, .vp',   where: 'after' },
    { id: 'eps',    size: '468x60',  sel: 'ul.eps',         where: 'after' },
    { id: 'rail',   size: '160x600', sel: 'body',           where: 'append', cls: 'ad-rail' },
    { id: 'footer', size: '728x90',  sel: 'footer.ft',      where: 'before' }
  ];
  function build(s) {
    var a = ADS[s.id] || {}, d = document.createElement('div');
    d.className = 'ad ad-' + s.size + (s.cls ? ' ' + s.cls : '');
    d.setAttribute('data-slot', s.id);
    if (a.code) {
      d.appendChild(document.createRange().createContextualFragment(a.code));
    } else if (a.img) {
      var l = document.createElement('a');
      l.href = a.url || '#'; l.target = '_blank'; l.rel = 'sponsored noopener';
      var i = document.createElement('img');
      i.src = a.img; i.alt = 'โฆษณา'; i.loading = 'lazy';
      l.appendChild(i); d.appendChild(l);
    } else {
      d.appendChild(document.createTextNode(s.size));
    }
    return d;
  }
  // รอบที่ 1: หาตำแหน่งทั้งหมดก่อน (ไม่ให้ลำดับการ์ดเลื่อนเพราะโฆษณาที่แทรก)
  var jobs = [];
  SLOTS.forEach(function (s) {
    var els = document.querySelectorAll(s.sel);
    var el = els[(s.nth || 1) - 1];
    if (el) jobs.push({ s: s, el: el });
  });
  // รอบที่ 2: แทรก
  jobs.forEach(function (j) {
    var n = build(j.s), el = j.el, w = j.s.where;
    if ((w === 'after' || w === 'before') && el.parentNode.tagName === 'UL') {
      var li = document.createElement('li');
      li.className = 'ad-li'; li.appendChild(n); n = li;
    }
    if (w === 'prepend') el.insertBefore(n, el.firstChild);
    else if (w === 'append') el.appendChild(n);
    else if (w === 'before') el.parentNode.insertBefore(n, el);
    else el.parentNode.insertBefore(n, el.nextSibling);
  });
}

const BLOCK = () =>
  '<style>' + CSS + '</style><script>(' + clientAds.toString() + ')(' +
  JSON.stringify(ADS).replace(/</g, '\\u003c') + ');</script>';

module.exports = function (app) {
  app.use((req, res, next) => {
    if (req.path.startsWith('/admin') || req.path.startsWith('/api')) return next();
    const send = res.send.bind(res);
    res.send = function (body) {
      if (typeof body === 'string' && body.includes('</body>')) {
        const ct = String(res.get('Content-Type') || 'text/html');
        if (/html/i.test(ct)) {
          const i = body.lastIndexOf('</body>');
          body = body.slice(0, i) + BLOCK() + body.slice(i);
        }
      }
      return send(body);
    };
    next();
  });
};
