(() => {
'use strict';
const G = window.GIFT, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, H = document.documentElement;
const wait = ms => new Promise(r => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const BENI = '#C8202F', KIN = '#F1C232', SUMI = '#241A14', SHIRO = '#FFFFFF';
const anim = (n, k, o) => n.animate ? n.animate(k, Object.assign({ duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' }, o)) : { finished: Promise.resolve(), cancel() {} };

/* ---------- 記録：この端末の中だけ ---------- */
const KEY = 'katatataki-v1';
let S = { used: [], seen: false };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.used)) S = Object.assign(S, o); } catch (e) {}
S.used = S.used.filter(u => u && u.n >= 0 && u.n < G.tickets);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const NOS = [...Array(G.tickets).keys()], TOTAL = G.tickets, left = () => TOTAL - S.used.length;
const nextNo = () => NOS.findIndex(i => !S.used.some(u => u.n === i));

/* ---------- 音：その場で合成 ---------- */
const snd = (() => {
  const AC = window.AudioContext || window.webkitAudioContext; let ac, out, buf, on = true;
  const open = () => {
    if (!AC || !on) return;
    if (!ac) { ac = new AC(); out = ac.createDynamicsCompressor(); out.connect(ac.destination); buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state !== 'running') { const p = ac.resume(); p && p.catch(() => {}); }
  };
  const ok = () => on && ac && ac.state === 'running';
  const env = (t, d, g, a) => { const n = ac.createGain(); n.gain.setValueAtTime(.0001, t); n.gain.exponentialRampToValueAtTime(g, t + a); n.gain.exponentialRampToValueAtTime(.0001, t + d); n.connect(out); return n; };
  const tone = (at, d, f, f2, g, type = 'sine', a = .004) => { const t = ac.currentTime + at, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); o.connect(env(t, d, g, a)); o.start(t); o.stop(t + d + .05); };
  const hiss = (at, d, f, f2, g, type = 'bandpass', q = 1) => { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = buf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); s.connect(b); b.connect(env(t, d, g, .004)); s.start(t, Math.random() * .5); s.stop(t + d + .05); };
  const P = f => (...a) => { if (ok()) f(...a); };
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(v => addEventListener(v, open, { capture: true, passive: true }));
  return {
    toggle() { on = !on; if (on) open(); else if (ac) ac.suspend(); return on; },
    kosu: P(() => hiss(0, .07, rnd(1800, 5000), 0, .13)),
    don: P(() => { tone(0, .3, 125, 40, .9); hiss(0, .1, 1200, 0, .5, 'lowpass'); }),
    pan: P(() => { hiss(0, .4, 700, 0, .7, 'highpass'); tone(0, .2, 170, 40, .7); for (let i = 0; i < 8; i++) hiss(rnd(.06, .5), .04, rnd(3000, 7000), 0, .2); }),
    shu: P(() => hiss(0, .5, 350, 5500, .4)),
    kira: P(() => [2093, 2637, 3136, 4186].forEach((f, i) => tone(i * .055, .45, f, 0, .07))),
    biri: P(p => hiss(0, .05, 1500 + p * 2600, 0, .32, 'bandpass', .6)),
    zubaa: P(() => { hiss(0, .28, 1600, 5200, .6, 'bandpass', .5); tone(.02, .12, 220, 90, .3, 'triangle'); }),
    ton: P(k => { tone(0, .13, k ? 175 : 150, 70, .6); hiss(0, .04, 700, 0, .25, 'lowpass'); }),
    wa: P(() => { [523, 659, 784].forEach((f, i) => tone(i * .09, .15, f, 0, .09, 'triangle')); [1046, 1318, 1568].forEach(f => tone(.28, .9, f, 0, .1, 'triangle')); }),
    chin: P(() => [0, .5, 1].forEach(t => { tone(t, .7, 1760, 0, .22, 'triangle'); tone(t, .5, 2637, 0, .08); })),
    pi: P(on => tone(0, .09, on ? 1175 : 784, 0, .14, 'triangle')),
  };
})();
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

/* ---------- 紙吹雪：1枚の canvas に描く ---------- */
const fx = (() => {
  const c = $('#fx'), x = c.getContext && c.getContext('2d'); let ps = [], raf = 0, last = 0, W, Hh;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; Hh = innerHeight; c.width = W * d; c.height = Hh * d; x && x.setTransform(d, 0, 0, d, 0, 0); };
  if (x) { size(); addEventListener('resize', size); }
  const tick = t => {
    const k = Math.min(2.2, (t - last) / 16.67 || 1); last = t; x.clearRect(0, 0, W, Hh);
    ps = ps.filter(p => p.life > 0 && p.y < Hh + 40);
    for (const p of ps) {
      p.vy += p.g * k; p.vx *= Math.pow(p.drag, k); p.vy *= Math.pow(p.drag, k); p.ph += p.w * k; p.x += (p.vx + Math.sin(p.ph) * p.sw) * k; p.y += p.vy * k; p.r += p.vr * k; p.life -= k;
      x.save(); x.globalAlpha = Math.min(1, p.life / 24); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, p.flat ? 1 : Math.cos(p.ph)); x.fillStyle = p.c;
      if (p.round) { x.beginPath(); x.arc(0, 0, p.s / 2, 0, 7); x.fill(); } else x.fillRect(-p.s / 2, -p.l / 2, p.s, p.l);
      x.restore();
    }
    raf = ps.length ? requestAnimationFrame(tick) : 0;
  };
  const add = p => { if (!x) return; ps.push(Object.assign({ vx: 0, vy: 0, g: .32, drag: .955, ph: rnd(0, 6), w: rnd(.1, .25), sw: .8, r: rnd(0, 6), vr: rnd(-.2, .2), s: rnd(8, 13), l: rnd(10, 18), life: 170, c: KIN }, p)); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const COL = [BENI, KIN, SHIRO, '#FFE08A', BENI, '#1F5B3A'];
  const gun = (px, py, deg, n = 70) => { if (RM) return; for (let i = 0; i < n; i++) { const a = (deg + rnd(-22, 22)) * Math.PI / 180, v = rnd(14, 40) * clamp(innerHeight / 800, .75, 1.3); add({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: COL[i % 6], round: i % 7 === 0, l: i % 5 ? rnd(10, 16) : rnd(22, 34), s: i % 5 ? rnd(8, 12) : 5 }); } };
  return {
    crackers() { buzz([30, 30, 70]); snd.pan(); gun(-6, innerHeight * .92, -62); setTimeout(() => { snd.pan(); gun(innerWidth + 6, innerHeight * .92, -118); }, 110); },
    rain(n = 90) { if (!RM) for (let i = 0; i < n; i++) setTimeout(() => add({ x: rnd(0, innerWidth), y: -20, vy: rnd(1, 4), g: .06, drag: .985, c: COL[i % 6], life: 320 }), rnd(0, 1800)); },
    shave(px, py) { for (let i = 0; i < 2; i++) add({ x: px, y: py, vx: rnd(-2.4, 2.4), vy: rnd(-1.5, 2), s: rnd(3, 6), l: rnd(3, 6), life: 34, flat: 1, c: Math.random() < .3 ? '#FFE08A' : '#B9B4AA' }); },
    bits(px, py, n = 16) { if (!RM) for (let i = 0; i < n; i++) add({ x: px, y: py + rnd(-110, 110), vx: rnd(-3, 5), vy: rnd(-4, 1), s: rnd(3, 7), l: rnd(3, 7), life: 60, c: i % 2 ? '#D9EBD9' : '#8DBB97' }); },
  };
})();
const onoBox = $('#ono');
const ono = (t, x, y, { size = 60, rot = -8, dur = 1000, color = BENI } = {}) => {
  if (RM) return; const b = el('b', '', t); b.style.cssText = `font-size:${size}px;color:${color};left:${x}px;top:${y}px`; onoBox.append(b);
  const T = (s, d) => `translate(-50%,-50%) translateY(${d}px) rotate(${rot}deg) scale(${s})`;
  anim(b, [{ transform: T(.2, 0), opacity: 0 }, { transform: T(1.25, 0), opacity: 1, offset: .2 }, { transform: T(1, 0), opacity: 1, offset: .34 }, { transform: T(1, -6), opacity: 1, offset: .75 }, { transform: T(1.06, -18), opacity: 0 }], { duration: dur, easing: 'ease-out', fill: 'forwards' }).finished.then(() => b.remove(), () => b.remove());
};
const shake = (n, a = 9) => RM || anim(n, [0, 1, 2, 3, 4, 5].map(i => ({ transform: i === 5 ? 'none' : `translate(${rnd(-a, a) * (1 - i / 5)}px,${rnd(-a, a) * (1 - i / 5)}px)` })), { duration: 300, easing: 'linear' });

/* ---------- 絵 ---------- */
const L = `stroke="${SUMI}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const FACE = calm => `
  <circle cx="35" cy="52" r="8" fill="#F3C7A0" ${L}/><circle cx="105" cy="52" r="8" fill="#F3C7A0" ${L}/>
  <path d="M36 48C36 22 52 10 70 10s34 12 34 38c0 26-14 42-34 42S36 74 36 48z" fill="#F7D2AE" ${L}/>
  <path d="M36 52C28 34 36 8 70 7s42 27 34 45c-3-3-6-10-7-17-3-13-12-19-27-19s-24 6-27 19c-1 7-4 14-7 17z" fill="#2B2320" ${L}/>
  <path d="M46 42q7-5 14-1M80 41q7-4 14 1" fill="none" stroke="#5A4A40" stroke-width="4" stroke-linecap="round"/>
  ${calm ? `<path d="M46 56q7 6 14 0M80 56q7 6 14 0" fill="none" ${L}/>` : `<circle cx="54" cy="55" r="3.6" fill="${SUMI}"/><circle cx="86" cy="55" r="3.6" fill="${SUMI}"/>`}
  <circle cx="45" cy="70" r="5" fill="#F0A48C"/><circle cx="95" cy="70" r="5" fill="#F0A48C"/>
  ${calm ? `<path d="M61 75q9 7 18 0" fill="none" ${L}/>` : `<path d="M57 71h26c0 9-5 14-13 14s-13-5-13-14z" fill="#8E1B22" ${L}/>`}`;
const DAD = () => `<svg viewBox="-6 -8 152 186" aria-hidden="true">
  <path d="M54 146v22h-11M86 146v22h11" fill="none" stroke="${SUMI}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <g fill="none" stroke="${SUMI}" stroke-width="19" stroke-linecap="round"><path d="M42 106Q14 96 12 62M98 106q28-10 30-44"/></g>
  <g fill="none" stroke="#4A3350" stroke-width="12" stroke-linecap="round"><path d="M42 106Q14 96 12 66M98 106q28-10 30-40"/></g>
  <circle cx="11" cy="52" r="9.5" fill="#F7D2AE" ${L}/><circle cx="129" cy="52" r="9.5" fill="#F7D2AE" ${L}/>
  <path d="M40 98q30-14 60 0l5 52H35z" fill="#4A3350" ${L}/>
  <path d="M42 95l18-6 43 48 2 14H88z" fill="#fff" ${L}/>
  <text transform="translate(57 97.5) rotate(49.5)" font-family="Dela,sans-serif" font-size="10.8" fill="${BENI}" textLength="58" lengthAdjust="spacingAndGlyphs">${G.sash}</text>
  ${FACE(false)}</svg>`;
const FIST = f => { const x = f ? 236 : 64; return `<g id="f${f}"><path d="M${x} 84V122" stroke="${SUMI}" stroke-width="42" stroke-linecap="round"/><path d="M${x} 84V120" stroke="#fff" stroke-width="34" stroke-linecap="round"/><path d="M${x - 21} 112h42v22a15 15 0 0 1-15 15h-12a15 15 0 0 1-15-15z" fill="#F7D2AE" ${L}/><path d="M${x - 11} 134v14M${x} 134v15M${x + 11} 134v14" stroke="${SUMI}" stroke-width="3.5" stroke-linecap="round"/></g>`; };
const SCENE = `<svg viewBox="0 -24 300 276" aria-hidden="true">
  <g id="son"><path d="M43 140C40 84 66 58 116 54h68c50 4 76 30 73 86z" fill="#fff" ${L}/><g transform="translate(0 -22)"><path d="M116 62C112 30 128 14 150 14s38 16 34 48c-2 16-14 26-34 26s-32-10-34-26z" fill="#F7D2AE" ${L}/><path d="M112 52C106 20 128 2 152 3c26 1 42 20 36 49-5-9-8-13-14-17-14 5-34 4-46-1-7 4-12 10-16 18z" fill="${SUMI}"/><circle cx="138" cy="53" r="3.6" fill="${SUMI}"/><circle cx="163" cy="53" r="3.6" fill="${SUMI}"/><path d="M143 65q8 6 15 0" fill="none" ${L}/></g></g>
  <g id="oya"><path d="M20 250c0-62 34-88 78-92h104c44 4 78 30 78 92z" fill="#4A3350" ${L}/><path d="M118 152l32 40 32-40" fill="#fff" ${L}/><g transform="translate(62 50) scale(1.26)">${FACE(true)}</g></g>
  ${FIST(0)}${FIST(1)}</svg>`;
const HAND = `<svg viewBox="0 0 60 72" aria-hidden="true"><path d="M21 7a6.5 6.5 0 0 1 13 0v24l3-1a6 6 0 0 1 6 3 6 6 0 0 1 6 3 6 6 0 0 1 6 5v13c0 10-7 16-17 16h-5c-7 0-11-3-15-9L7 47a5.5 5.5 0 0 1 9-6l5 5z" fill="#fff" ${L}/></svg>`;
const ARROW = `<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M5 5l19 19M24 8v16H8" fill="none" stroke="#1F5B3A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
{ // 券の地紋：波線を重ねる
  let p = ''; for (let i = 0; i < 9; i++) { let d = ''; for (let x = 0; x <= 80; x += 4) d += `${x ? 'L' : 'M'}${x} ${(20 + Math.sin(x / 80 * 2 * Math.PI + i * .7) * (4 + i * 1.6)).toFixed(1)}`; p += `<path d="${d}"/>`; }
  H.style.setProperty('--gui', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><g fill="none" stroke="#8DBB97" stroke-width=".7" opacity=".75">${p}</g></svg>`)}")`);
}

/* ---------- 文字を流しこむ ---------- */
$$('[data-day]').forEach(n => n.textContent = G.day);
$$('[data-call]').forEach(n => n.textContent = G.call); $$('[data-from]').forEach(n => n.textContent = G.from);
$('#walk .ic').innerHTML = DAD(); $('#scene').innerHTML = SCENE;
const row = G.news.map(t => `<span>${t}</span>`).join('');
$('#newsin').innerHTML = row + row.replace(/<span>/g, '<span aria-hidden="true">');
$('#newsin').style.setProperty('--t', G.news.join('').length * .32 + 's');
const nw = $('#news'), stopNews = () => nw.classList.toggle('stop');
nw.onclick = stopNews; nw.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stopNews(); } };
$('#tegami').innerHTML = G.letter.map(t => `<p>${t}</p>`).join('') + `<p class="sg">${G.from}より</p>`;
$('#snd').onclick = e => { const on = snd.toggle(); e.currentTarget.textContent = on ? '音 あり' : '音 なし'; e.currentTarget.setAttribute('aria-pressed', on); };

/* ---------- 舞台：文字が落ちてきて、灯りが走る ---------- */
let showing = false;
async function show() {
  if (showing || RM) return; showing = true;
  const gs = $$('.show .g'), dad = $('#ph'), beam = $('#beam');
  gs.forEach((g, i) => {
    anim(g, [{ transform: 'translateY(-130%) rotate(-7deg)', opacity: 0, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'none', opacity: 1, offset: .5 }, { transform: 'scale(1.16,.74)', offset: .6 }, { transform: 'translateY(-9%) scale(.95,1.07)', offset: .76 }, { transform: 'scale(1.03,.96)', offset: .88 }, { transform: 'none' }], { duration: 620, delay: i * 105, fill: 'backwards', easing: 'ease-out' });
    setTimeout(() => snd.ton(i % 2), i * 105 + 300);
  });
  anim(dad, [{ transform: 'translateY(110%)', easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: 'translateY(-5%)', offset: .55 }, { transform: 'translateY(2%)', offset: .78 }, { transform: 'none' }], { duration: 850, delay: 850, fill: 'backwards' });
  $$('.tag').forEach(t => anim(t, [{ opacity: 0 }, { opacity: 0 }], { duration: 1950 }));
  anim(beam, [{ transform: 'rotate(26deg)' }, { transform: 'rotate(-26deg)', offset: .55 }, { transform: 'rotate(6deg)', offset: .85 }, { transform: 'none' }], { duration: 2600, easing: 'ease-in-out' });
  await wait(1750);
  gs.forEach((g, i) => anim(g, [{ transform: 'none', color: BENI }, { transform: 'translateY(-14%) scale(.96,1.06)', color: '#FF5A4D', offset: .35 }, { transform: 'scale(1.06,.93)', offset: .7 }, { transform: 'none', color: BENI }], { duration: 480, delay: i * 70 }));
  anim(dad, [{ transform: 'none' }, { transform: 'translateY(-4%) rotate(-2.5deg)', offset: .25 }, { transform: 'none', offset: .5 }, { transform: 'translateY(-4%) rotate(2.5deg)', offset: .75 }, { transform: 'none' }], { duration: 1000, delay: 480 });
  $$('.tag').forEach((t, i) => anim(t, [{ transform: 'scale(0)' }, { transform: 'scale(1.18)', offset: .6 }, { transform: 'none' }], { duration: 380, delay: 200 + i * 420, fill: 'backwards' }));
  await wait(1500); $('#cta').classList.remove('kira'); void $('#cta').offsetWidth; $('#cta').classList.add('kira'); showing = false;
}
$('#show').onclick = () => { if (!showing) { fx.crackers(); show(); } };

/* ---------- 最初の1枚：けずる → ハンコ → クラッカー → ボタンへ飛ぶ ---------- */
function intro() {
  scrollTo(0, 0); H.classList.add('lock');
  const v = el('div', 'intro', `<div class="bg"></div><h2>${G.call}宛ての、<br>お届けものです。</h2>
    <div class="card"><p class="hd"><span>${G.sash}さま</span><span>${G.day}のぶん</span></p>
    <div class="pit"><p class="o">誕生日<br>おめでとう</p><p class="zai">ございました！</p><canvas aria-label="指でけずると、文字が出てきます"></canvas></div>
    <p class="ftx">肩叩き券${TOTAL}枚つき</p></div>
    <p class="tip">銀色のところを、指でゴシゴシ<br>けずってください。</p><button class="skip" type="button">とばす</button>`);
  v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'お祝いのカード');
  v.style.setProperty('--ih', innerHeight + 'px'); document.body.append(v);
  const card = v.querySelector('.card'), cv = v.querySelector('canvas'), hold = e => { if (e.cancelable) e.preventDefault(); };
  v.addEventListener('touchmove', hold, { passive: false });
  let over = false;
  const close = () => { if (over) return; over = true; H.classList.remove('lock'); v.remove(); S.seen = true; save(); show(); };
  v.querySelector('.skip').onclick = close;
  if (!RM) anim(card, [{ transform: 'translateY(60px) rotate(-4deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, fill: 'backwards' });

  const c = cv.getContext && cv.getContext('2d'); if (!c) return;
  const W = cv.offsetWidth, Hh = cv.offsetHeight, d = Math.min(2, devicePixelRatio || 1), N = 11, nx = Math.ceil(W / N), ny = Math.ceil(Hh / N), hit = new Uint8Array(nx * ny), R = 30;
  cv.width = W * d; cv.height = Hh * d; c.setTransform(d, 0, 0, d, 0, 0);
  const paint = () => {
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#C4C0B7'; c.fillRect(0, 0, W, Hh); c.strokeStyle = '#B1ACA1'; c.lineWidth = 3;
    for (let x = -Hh; x < W; x += 13) { c.beginPath(); c.moveTo(x, Hh); c.lineTo(x + Hh, 0); c.stroke(); }
    c.fillStyle = SUMI; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '400 30px Dela,sans-serif'; c.fillText('ここをけずる', W / 2, Hh / 2);
  };
  paint(); let n = 0, down = false, p0 = null, tS = 0, fin = false, touched = false;
  document.fonts && document.fonts.load('30px Dela', 'ここをけずる').then(() => { if (!touched) paint(); }, () => {});
  const hand = el('div', 'hand', HAND); v.append(hand);
  { const r = cv.getBoundingClientRect(), a = (x, y) => ({ transform: `translate(${r.left + r.width * x - 14}px,${r.top + r.height * y}px)` }); RM ? hand.style.transform = a(.7, .6).transform : anim(hand, [a(.12, .55), a(.78, .4), a(.18, .7), a(.8, .62)], { duration: 2200, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }); }
  const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * Hh / r.height }; };
  const rub = (a, b) => {
    c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round'; c.lineWidth = R * 2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x + .1, b.y); c.stroke();
    const m = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6));
    for (let k = 0; k <= m; k++) { const x = a.x + (b.x - a.x) * k / m, y = a.y + (b.y - a.y) * k / m; for (let j = Math.max(0, (y - R) / N | 0); j <= Math.min(ny - 1, (y + R) / N | 0); j++) for (let i = Math.max(0, (x - R) / N | 0); i <= Math.min(nx - 1, (x + R) / N | 0); i++) if (!hit[j * nx + i] && Math.hypot((i + .5) * N - x, (j + .5) * N - y) < R) { hit[j * nx + i] = 1; n++; } }
    if (!fin && n / hit.length > .42) { fin = true; reveal(); }
  };
  cv.onpointerdown = e => { if (fin) return; e.preventDefault(); touched = true; hand.remove(); down = true; try { cv.setPointerCapture(e.pointerId); } catch (_) {} p0 = at(e); rub(p0, p0); };
  cv.onpointermove = e => { if (!down || fin) return; const es = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (es.length ? es : [e]).forEach(q => { const p = at(q); rub(p0, p); p0 = p; }); const t = performance.now(); if (t - tS > 45) { tS = t; snd.kosu(); fx.shave(e.clientX, e.clientY); buzz(6); } };
  cv.onpointerup = cv.onpointercancel = () => { down = false; };

  async function reveal() {
    const zai = v.querySelector('.zai'), h2 = v.querySelector('h2'), tip = v.querySelector('.tip');
    anim(cv, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }); snd.wa(); tip.style.visibility = 'hidden';
    v.querySelector('.skip').hidden = true;
    await wait(1150); if (over) return;                       // 「誕生日おめでとう」を読ませて、間をとる
    v.querySelector('.o').style.transform = 'translateY(-44px)';
    zai.style.opacity = 1; zai.style.transform = 'translate(-50%,0) rotate(-3deg)'; snd.don(); buzz(60);
    if (!RM) anim(zai, [{ transform: 'translate(-50%,0) scale(3) rotate(-16deg)', opacity: 0 }, { transform: 'translate(-50%,0) scale(.9) rotate(-3deg)', opacity: 1, offset: .6 }, { transform: 'translate(-50%,0) rotate(-3deg)' }], { duration: 300, easing: 'cubic-bezier(.5,0,.75,0)' });
    setTimeout(() => shake(card), 170); h2.innerHTML = `${G.day}の、<br>お祝いです。`;
    await wait(620); if (over) return; fx.crackers(); const r = card.getBoundingClientRect(); ono('パーン！', innerWidth / 2, Math.min(innerHeight - 70, r.bottom + 60), { size: 68, color: KIN });
    await wait(1900); if (over) return; fly(card);
  }
  function fly(card) {
    const a = card.getBoundingClientRect(), b = $('#cta').getBoundingClientRect(), by = Math.min(b.top + b.height / 2, innerHeight - 44), dx = b.left + b.width / 2 - a.left - a.width / 2, dy = by - a.top - a.height / 2;
    const mk = o => { const k = card.cloneNode(true); k.classList.add('fly'); k.querySelector('canvas').remove(); Object.assign(k.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', opacity: o }); onoBox.append(k); return k; };
    const ks = RM ? [] : [mk(1), mk(.4), mk(.2)]; snd.shu(); close();
    ks.forEach((k, i) => anim(k, [{ transform: 'none' }, { transform: `translate(${-dx * .05}px,${-dy * .06}px) scale(1.06) rotate(-5deg)`, offset: .25 }, { transform: `translate(${dx}px,${dy}px) scale(.2) rotate(8deg)`, offset: .94 }, { transform: `translate(${dx}px,${dy}px) scale(.08)`, opacity: 0 }], { duration: 760, delay: i * 55, easing: 'cubic-bezier(.6,-.05,.25,1)', fill: 'forwards' }).finished.then(() => { k.remove(); if (!i) { snd.kira(); buzz(20); anim($('#cta'), [{ transform: 'none' }, { transform: 'scale(1.08)', offset: .3 }, { transform: 'scale(.97)', offset: .65 }, { transform: 'none' }], { duration: 480 }); } }, () => k.remove()));
  }
}
$('#replay').onclick = () => intro();

/* ---------- 回数券 ---------- */
let busy = false, fresh = -1;
const mmdd = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
function draw() {
  const i = nextNo(), n = left(), book = $('#book'); $$('[data-left]').forEach(b => b.textContent = n);
  if (i < 0) book.innerHTML = `<div class="out"><b>完売御礼</b><p>${TOTAL}枚、使い切りました。<br>おかわりは、${G.from}に直接どうぞ。</p></div>`;
  else {
    book.innerHTML = `${n > 2 ? '<div class="under"></div>' : ''}${n > 1 ? '<div class="under"></div>' : ''}<div class="tk"><div class="tm1"><p class="no"><span>No.${String(i + 1).padStart(3, '0')}</span><span>のこり${n}枚</span></p><p class="nm">肩叩き券</p><p class="cs">1枚で${G.minutes}分</p><p class="ft2">有効期限　一生<br>発行　${G.from}</p></div><div class="stub"><span>もぎり</span><i>${ARROW}</i></div></div>`;
    tear(book.querySelector('.stub'));
  }
  $('#use').hidden = i < 0;
  const last = S.used[S.used.length - 1]; $('#undo').hidden = !last || Date.now() - last.at > 864e5;
  $('#used').innerHTML = NOS.map(k => { const u = S.used.find(u => u.n === k); return u ? `<li class="on${k === fresh ? ' new' : ''}" style="--r:${(k * 37 % 25) - 12}deg" aria-label="${k + 1}枚目 ${mmdd(u.at)}に使用"><b>済</b><small>${mmdd(u.at)}</small></li>` : `<li aria-label="${k + 1}枚目 まだ使っていません">${k + 1}</li>`; }).join('');
  fresh = -1;
}
function tear(stub) {   // つまんで引っぱる。半分より手前で放すと、もとに戻る
  let s = null, p = 0, lastP = 0;
  stub.onpointerdown = e => { if (busy) return; s = { x: e.clientX, y: e.clientY }; lastP = 0; try { stub.setPointerCapture(e.pointerId); } catch (_) {} };
  stub.onpointermove = e => {
    if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; p = clamp(Math.hypot(dx, dy) / 120, 0, 1);
    stub.style.transform = `translate(${dx * .55 * p}px,${dy * .55 * p}px) rotate(${p * 17}deg)`;
    if (Math.abs(p - lastP) > .05) { lastP = p; snd.biri(p); buzz(5); }
    if (p >= 1) { s = null; rip(stub); }
  };
  stub.onpointerup = stub.onpointercancel = () => { if (!s) return; s = null; if (p > .55) return rip(stub); const f = stub.style.transform; stub.style.transform = ''; if (f && !RM) anim(stub, [{ transform: f }, { transform: 'rotate(-3deg)', offset: .6 }, { transform: 'none' }], { duration: 320 }); };
}
async function rip(stub) {
  if (busy) return; busy = true; const r = stub.getBoundingClientRect(), from = stub.style.transform || 'none'; snd.zubaa(); buzz([20, 20, 40]); fx.bits(r.left, r.top + r.height / 2, 22); ono('ビリッ！', clamp(r.left - 40, 120, innerWidth - 120), clamp(r.top + 40, 60, innerHeight - 60), { size: 66 });
  if (!RM) { anim(stub, [{ transform: from, opacity: 1 }, { transform: `translate(${innerWidth * .4}px,-140px) rotate(80deg)`, opacity: 1, offset: .5 }, { transform: `translate(${innerWidth * .6}px,260px) rotate(190deg)`, opacity: 0 }], { duration: 820, easing: 'ease-out', fill: 'forwards' }); } else stub.style.visibility = 'hidden';
  await wait(RM ? 100 : 820);
  busy = false; modal($('#ask'), true, $('#yes'));   // ちぎったあとで、息子がいるか聞く。いなければ券は元どおり
}
const restore = () => { const u = S.used.pop(); save(); draw(); return u; };
$('#undo').onclick = () => { restore(); snd.pi(false); };
let backTo = null;
const modal = (n, on, focus) => { n.hidden = !on; H.classList.toggle('lock', on); [...document.body.children].forEach(c => { if (c !== n && !/SCRIPT|CANVAS/.test(c.tagName)) c.inert = on; }); if (on) { backTo = document.activeElement; focus.focus({ preventScroll: true }); } else if (backTo && backTo.isConnected) backTo.focus({ preventScroll: true }); };
$('#use').onclick = () => { const s = $('.stub'); if (s) rip(s); };
$('#no').onclick = () => { modal($('#ask'), false); draw(); };
$('#yes').onclick = () => { modal($('#ask'), false); const n = nextNo(); if (n < 0) return; S.used.push({ n, at: Date.now() }); save(); start(n); };

/* ---------- 肩叩き中 ---------- */
let run = null, lock = null;
function start(n) {
  const ms = G.minutes * 6e4; $('#ses-n').textContent = '画面をたたくと、いっしょに叩けます。'; $('#ses-t').textContent = 'ただいま、肩叩き中'; $('#ton').textContent = 0;
  modal($('#sess'), true, $('#end')); $('#sess').scrollTop = 0;
  run = { n, end: Date.now() + ms, ton: 0, k: 0, done: false }; clock();
  run.iv = setInterval(clock, 250); run.hit = setInterval(() => hit(), 430);
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => { if (run) lock = l; else l.release(); }, () => {}); } catch (e) {}
}
function clock() {
  if (!run) return; const s = Math.max(0, Math.ceil((run.end - Date.now()) / 1000)); $('#tm').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;
  if (!s && !run.done) { run.done = true; clearInterval(run.hit); snd.chin(); buzz([200, 100, 200]); $('#ses-t').textContent = 'お時間です'; $('#ses-n').textContent = `「もうちょっと」は、${G.from}と交渉してください。`; }
}
function hit(big) {
  if (!run || (document.hidden && !big)) return; const k = run.k ^= 1; run.ton++; $('#ton').textContent = run.ton; snd.ton(k); if (RM) return;
  anim($('#f' + k), [{ transform: 'translateY(-34px)' }, { transform: 'translateY(12px)', offset: .45 }, { transform: 'translateY(-34px)' }], { duration: 400, easing: 'ease-in-out' });
  anim($('#oya'), [{ transform: 'none' }, { transform: 'translateY(5px)', offset: .5 }, { transform: 'none' }], { duration: 380 });
  if (big || run.ton % 4 === 1) { const r = $('#f' + k).getBoundingClientRect(); buzz(12); ono(big ? 'トン！' : 'トン', clamp(r.left + r.width / 2 + (k ? 34 : -34), 50, innerWidth - 50), r.bottom - 20 + rnd(-14, 14), { size: big ? 50 : 34, rot: rnd(-14, 14), dur: 620 }); }
}
$('#sess').addEventListener('pointerdown', e => { if (!e.target.closest('button') && run && !run.done) hit(true); });
function stop() { clearInterval(run.iv); clearInterval(run.hit); run = null; if (lock) { lock.release().catch(() => {}); lock = null; } onoBox.replaceChildren(); modal($('#sess'), false); }
$('#end').onclick = () => { fresh = run.n; stop(); draw(); snd.don(); buzz(40); if (!left()) { fx.crackers(); fx.rain(120); } $('#used').scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' }); };
$('#back').onclick = () => { stop(); restore(); snd.pi(false); };

/* ---------- 見えたら動く ---------- */
$('#again').onclick = () => { fx.crackers(); fx.rain(140); ono('祝！！', innerWidth / 2, innerHeight * .34, { size: 110, dur: 1500, color: KIN }); snd.wa(); };
draw();
const see = (n, f, th) => { if (!('IntersectionObserver' in window)) return; const o = new IntersectionObserver(es => f(es[es.length - 1], o), { threshold: th }); o.observe(n); };
let heroOut = false, kenIn = false; const st = $('#stick'), upd = () => st.classList.toggle('on', heroOut && !kenIn && left() > 0);
see($('#cta'), e => { heroOut = !e.isIntersecting && e.boundingClientRect.top < 0; upd(); }, [0]);
see($('#ken'), e => { kenIn = e.isIntersecting; upd(); }, [0, .05]);
if (!RM) {
  see($('#road'), (e, o) => { if (e.isIntersecting) { o.disconnect(); anim($('#walk'), [{ transform: 'translateX(-130px)' }, { transform: 'none' }], { duration: 1300, easing: 'linear' }); anim($('#walk .ic'), [{ transform: 'none' }, { transform: 'translateY(-12px) rotate(5deg)' }, { transform: 'none' }], { duration: 325, iterations: 4 }); } }, .5);
  see($('#tegami'), (e, o) => { if (e.isIntersecting) { o.disconnect(); $$('#tegami p').forEach((p, i) => anim(p, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1100, delay: i * 950, easing: 'linear', fill: 'backwards' })); } }, .45);
}
if (S.seen || new URLSearchParams(location.search).get('intro') === '0') show(); else intro();
})();
