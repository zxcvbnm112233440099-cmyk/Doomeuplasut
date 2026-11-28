/* ตัวเล่นวิดีโอของเว็บ: รองรับ .mp4/.webm และ HLS (.m3u8) */
(function () {
  const $ = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.textContent = h; return e; };
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };

  document.querySelectorAll('.vp').forEach(root => {
    const v = root.querySelector('video'), src = root.dataset.src, key = 'vp:' + root.dataset.key, next = root.dataset.next;
    let hls = null, hideT;

    /* --- source --- */
    const fail = t => { root.classList.add('err'); root.querySelector('.vmsg').textContent = t || 'เล่นวิดีโอไม่ได้ ลองรีเฟรชหรือตรวจลิงก์'; };
    const qSel = $('select'); qSel.setAttribute('aria-label', 'ความคมชัด'); qSel.hidden = true;
    if (root.dataset.type === 'hls') {
      if (window.Hls && Hls.isSupported()) {
        hls = new Hls(); hls.loadSource(src); hls.attachMedia(v);
        hls.on(Hls.Events.MANIFEST_PARSED, (_, d) => {
          if (d.levels.length > 1) {
            qSel.hidden = false; qSel.innerHTML = '<option value="-1">อัตโนมัติ</option>' + d.levels.map((l, i) => `<option value="${i}">${l.height ? l.height + 'p' : Math.round(l.bitrate / 1000) + 'k'}</option>`).join('');
          }
        });
        hls.on(Hls.Events.ERROR, (_, e) => { if (e.fatal) { if (e.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad(); else fail(); } });
      } else if (v.canPlayType('application/vnd.apple.mpegurl')) v.src = src;
      else fail('เบราว์เซอร์นี้เล่นไฟล์ .m3u8 ไม่ได้');
    } else v.src = src;
    qSel.onchange = () => { if (hls) hls.currentLevel = Number(qSel.value); };
    v.addEventListener('error', () => { if (!hls) fail(); });

    /* --- controls --- */
    const big = $('button', 'vbig', '▶'); big.setAttribute('aria-label', 'เล่น');
    const msg = $('div', 'vmsg'), bar = $('div', 'vc');
    const seek = $('input'); seek.type = 'range'; seek.min = 0; seek.max = 1000; seek.value = 0; seek.setAttribute('aria-label', 'เลื่อนเวลา');
    const row = $('div', 'vr');
    const pp = $('button', '', '▶'), b10 = $('button', '', '↺ 10'), f10 = $('button', '', '10 ↻'), tm = $('span', 'vt', '0:00 / 0:00');
    const mute = $('button', '', '🔊'), vol = $('input', 'vol'); vol.type = 'range'; vol.min = 0; vol.max = 1; vol.step = .05; vol.value = 1; vol.setAttribute('aria-label', 'ระดับเสียง');
    const sp = $('select'); sp.setAttribute('aria-label', 'ความเร็ว'); [.5, .75, 1, 1.25, 1.5, 2].forEach(r => sp.add(new Option(r + 'x', r, false, r === 1)));
    const fs = $('button', '', '⛶'); fs.setAttribute('aria-label', 'เต็มจอ');
    [[pp, 'เล่น/หยุด'], [b10, 'ย้อน 10 วินาที'], [f10, 'ข้าม 10 วินาที'], [mute, 'ปิดเสียง']].forEach(([b, l]) => b.setAttribute('aria-label', l));
    row.append(pp, b10, f10, tm, mute, vol, $('span', 'vsp'), qSel, sp);
    if (next) { const n = $('a', '', 'ตอนถัดไป ▶'); n.href = next; row.append(n); }
    row.append(fs); bar.append(seek, row); root.append(big, bar, msg);

    const toggle = () => v.paused ? v.play().catch(() => { }) : v.pause();
    const skip = d => { v.currentTime = Math.min(Math.max(0, v.currentTime + d), v.duration || 1e9); };
    const full = () => document.fullscreenElement ? document.exitFullscreen() : (root.requestFullscreen ? root.requestFullscreen() : v.webkitEnterFullscreen && v.webkitEnterFullscreen());
    pp.onclick = big.onclick = toggle; b10.onclick = () => skip(-10); f10.onclick = () => skip(10); fs.onclick = full;
    v.onclick = toggle; v.ondblclick = full;
    mute.onclick = () => { v.muted = !v.muted; };
    vol.oninput = () => { v.volume = Number(vol.value); v.muted = v.volume === 0; };
    sp.onchange = () => { v.playbackRate = Number(sp.value); };
    seek.oninput = () => { if (v.duration) v.currentTime = seek.value / 1000 * v.duration; };

    const upd = () => { if (v.duration) { seek.value = v.currentTime / v.duration * 1000; } tm.textContent = fmt(v.currentTime) + ' / ' + fmt(v.duration); };
    v.addEventListener('timeupdate', upd); v.addEventListener('loadedmetadata', upd);
    v.addEventListener('play', () => { root.classList.add('play'); pp.textContent = '⏸'; });
    v.addEventListener('pause', () => { root.classList.remove('play', 'idle'); pp.textContent = '▶'; });
    v.addEventListener('volumechange', () => { mute.textContent = v.muted || v.volume === 0 ? '🔇' : '🔊'; });
    v.addEventListener('ended', () => { store.set(key, '0'); });

    /* --- resume --- */
    v.addEventListener('loadedmetadata', () => { const t = Number(store.get(key)); if (t > 5 && t < v.duration - 10) v.currentTime = t; });
    setInterval(() => { if (!v.paused && v.currentTime > 5) store.set(key, String(Math.floor(v.currentTime))); }, 5000);

    /* --- auto-hide + keyboard --- */
    const wake = () => { root.classList.remove('idle'); clearTimeout(hideT); if (!v.paused) hideT = setTimeout(() => root.classList.add('idle'), 3000); };
    ['mousemove', 'touchstart', 'keydown'].forEach(e => root.addEventListener(e, wake, { passive: true }));
    root.addEventListener('keydown', e => {
      if (/^(INPUT|SELECT)$/.test(e.target.tagName) && e.key !== 'f') return;
      const k = e.key; let used = true;
      if (k === ' ' || k === 'k') toggle(); else if (k === 'ArrowLeft') skip(-10); else if (k === 'ArrowRight') skip(10);
      else if (k === 'ArrowUp') v.volume = Math.min(1, v.volume + .1); else if (k === 'ArrowDown') v.volume = Math.max(0, v.volume - .1);
      else if (k === 'f') full(); else if (k === 'm') v.muted = !v.muted; else used = false;
      if (used) e.preventDefault();
    });
  });
})();
