import json
from flask import request
from app import app   # ใช้แอปเดิมโดยไม่แก้ไฟล์

# ---------- ใส่โฆษณาตรงนี้ ----------
# ใช้ "img" + "url" สำหรับแบนเนอร์ หรือ "code" สำหรับโค้ดจากเครือข่ายโฆษณา
# ช่องที่ว่างจะแสดงกรอบเทาบอกขนาด
ADS = {
    "top":    {"img": "", "url": ""},
    "side1":  {"img": "", "url": ""},
    "side2":  {"img": "", "url": ""},
    "side3":  {"img": "", "url": ""},
    "feed1":  {"img": "", "url": ""},
    "feed2":  {"img": "", "url": ""},
    "player": {"img": "", "url": ""},
    "detail": {"img": "", "url": ""},
    "mobile": {"img": "", "url": ""},
    "footer": {"img": "", "url": ""},
}

CSS = """
.ad{display:flex;align-items:center;justify-content:center;margin:16px auto;max-width:100%;
background:#f0f0f0;border:1px dashed #bbb;color:#888;font-size:12px;overflow:hidden;position:relative}
.ad::before{content:"โฆษณา";position:absolute;top:2px;left:6px;font-size:10px}
.ad img{max-width:100%;height:auto;display:block}
.ad-728x90{width:728px;height:90px}.ad-970x90{width:970px;height:90px}
.ad-468x60{width:468px;height:60px}.ad-300x250{width:300px;height:250px}
.ad-300x600{width:300px;height:600px}.ad-160x600{width:160px;height:600px}
.ad-320x100{width:320px;height:100px;display:none}
@media(max-width:768px){
.ad-728x90,.ad-970x90,.ad-468x60{width:100%;height:auto;min-height:60px}
.ad-300x600,.ad-160x600{display:none}.ad-320x100{display:flex}}
"""

JS = r"""
(function(){
var ADS = __ADS__;
// where: prepend | append | before | after   nth: ลำดับของ element ที่เลือก (เริ่มที่ 1)
// ปรับ selector ให้ตรงกับ class จริงของเว็บคุณได้ที่นี่
var SLOTS = [
 {id:'top',    size:'728x90',  sel:'body',  where:'prepend'},
 {id:'mobile', size:'320x100', sel:'main',  where:'prepend'},
 {id:'side1',  size:'300x250', sel:'aside', where:'prepend'},
 {id:'side2',  size:'300x600', sel:'aside', where:'append'},
 {id:'side3',  size:'160x600', sel:'aside', where:'append'},
 {id:'feed1',  size:'300x250', sel:'.card', where:'after', nth:4},
 {id:'feed2',  size:'468x60',  sel:'.card', where:'after', nth:8},
 {id:'player', size:'970x90',  sel:'video, #player, .player', where:'after', nth:1},
 {id:'detail', size:'728x90',  sel:'main',  where:'append', path:/detail/},
 {id:'footer', size:'728x90',  sel:'body',  where:'append'}
];
function build(s){
  var a = ADS[s.id] || {}, d = document.createElement('div');
  d.className = 'ad ad-' + s.size; d.dataset.slot = s.id;
  if (a.code) { d.appendChild(document.createRange().createContextualFragment(a.code)); }
  else if (a.img) {
    var l = document.createElement('a'); l.href = a.url || '#'; l.target = '_blank'; l.rel = 'sponsored noopener';
    var i = document.createElement('img'); i.src = a.img; i.alt = 'โฆษณา'; i.loading = 'lazy';
    l.appendChild(i); d.appendChild(l);
  } else { d.textContent = s.size; }
  return d;
}
SLOTS.forEach(function(s){
  if (s.path && !s.path.test(location.pathname)) return;
  var els = document.querySelectorAll(s.sel);
  var el = els[(s.nth || 1) - 1];
  if (!el) return;                       // ไม่เจอตำแหน่ง = ข้าม ไม่ทำให้หน้าพัง
  var n = build(s);
  if (s.where === 'prepend') el.prepend(n);
  else if (s.where === 'append') el.append(n);
  else if (s.where === 'before') el.before(n);
  else el.after(n);
});
})();
"""

@app.after_request
def inject_ads(resp):
    if resp.mimetype != "text/html" or request.path.startswith("/admin"):
        return resp
    html = resp.get_data(as_text=True)
    head, sep, tail = html.rpartition("</body>")
    if not sep:
        return resp
    data = json.dumps(ADS).replace("</", "<\\/")
    block = "<style>" + CSS + "</style><script>" + JS.replace("__ADS__", data) + "</script>"
    resp.set_data(head + block + sep + tail)
    return resp
    
@app.route("/googlec168d5bea9e897b0.html")
def google_verify():
    return "google-site-verification: googlec168d5bea9e897b0.html"

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
