/* แถบเมนูด้านล่าง (มือถือ) + ปุ่มกลับหลังบ้านสำหรับแอดมิน — แก้เมนูได้ที่ไฟล์นี้ไฟล์เดียว */
(function () {
  if (document.querySelector('.bn')) return;
  const ACTIVE = '#e0442e';
  const ICON = {
    home: '<path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    cal: '<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/><path d="M8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17.2h.01M12 17.2h.01M15.5 17.2h.01" stroke-width="2.4"/>',
    crown: '<path d="m4 8 4.5 4L12 5.5 15.5 12 20 8l-1.5 10h-13z"/><path d="M5.5 21h13"/>'
  };
  /* [ลิงก์, ชื่อ, ไอคอน, เงื่อนไขว่าอยู่หน้านี้] — แก้/เพิ่ม/ลบแท็บที่นี่ */
  const TABS = [
    ['/', 'หน้าแรก', 'home', p => p === '/'],
    ['/search', 'ค้นหา', 'search', p => p.indexOf('/search') === 0],
    ['/schedule', 'ตารางฉาย', 'cal', p => p.indexOf('/schedule') === 0],
    ['/admin', 'โปรไฟล์', 'crown', p => p.indexOf('/admin') === 0]
  ];

  const st = document.createElement('style');
  st.textContent = `
.bn{position:fixed;left:0;right:0;bottom:0;z-index:50;display:none;background:#0c0c12;border-top:1px solid #23232b;padding-bottom:env(safe-area-inset-bottom,0px)}
@media(max-width:768px){.bn{display:flex}body{padding-bottom:calc(76px + env(safe-area-inset-bottom,0px))}}
.bn a{flex:1;position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px 8px;color:#a3a3aa;font:700 .78rem/1.3 "Noto Sans Thai",system-ui,sans-serif;text-decoration:none}
.bn a svg{width:28px;height:28px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.bn a.on{color:${ACTIVE}}
.bn a.on::before{content:"";position:absolute;top:-1px;left:50%;width:48px;height:3px;margin-left:-24px;border-radius:0 0 3px 3px;background:${ACTIVE}}
.bn a:focus-visible,.bn-admin:focus-visible{outline:3px solid #f0b94a;outline-offset:-3px}
.bn .dot{position:absolute;top:8px;left:calc(50% + 16px);width:10px;height:10px;border-radius:50%;background:#f0b94a;display:none}
.bn.adm .dot{display:block}
.bn-admin{position:fixed;right:14px;bottom:20px;z-index:51;background:${ACTIVE};color:#fff;padding:10px 16px;border-radius:999px;font:700 .85rem "Noto Sans Thai",system-ui,sans-serif;text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.4)}
@media(max-width:768px){.bn-admin{bottom:calc(88px + env(safe-area-inset-bottom,0px))}}`;
  document.head.appendChild(st);

  const path = location.pathname.replace(/\/+$/, '') || '/';
  const nav = document.createElement('nav');
  nav.className = 'bn'; nav.setAttribute('aria-label', 'เมนูด้านล่าง');
  nav.innerHTML = TABS.map(t => {
    const on = t[3](path);
    return `<a href="${t[0]}"${on ? ' class="on" aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[t[2]]}</svg><span>${t[1]}</span>${t[2] === 'crown' ? '<i class="dot"></i>' : ''}</a>`;
  }).join('');
  document.body.appendChild(nav);

  /* แอดมินที่ล็อกอินอยู่: โชว์จุดเหลือง + ปุ่มกลับหลังบ้าน */
  fetch('/api/me', { credentials: 'same-origin' }).then(r => r.json()).then(d => {
    if (!d.authed) return;
    nav.classList.add('adm');
    if (path.indexOf('/admin') === 0) return;
    const b = document.createElement('a');
    b.className = 'bn-admin'; b.href = '/admin'; b.textContent = '⚙ กลับหลังบ้าน';
    document.body.appendChild(b);
  }).catch(() => { });
})();
