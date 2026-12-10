// Pixel Neon Lab : the city, the teleport, the lab you can click, the apps (Mel & Ada, 05/12/2026)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
window.PNL = window.PNL || {};

// ---------- Small helpers : glitch, toast, hearts ----------
PNL.glitch = el => {
  if (!el || calm) return;
  el.classList.remove('glitching'); void el.offsetWidth; el.classList.add('glitching');
  clearTimeout(el._g); el._g = setTimeout(() => el.classList.remove('glitching'), 420);
};
let toastTimer;
const toast = (msg, ms = 2600) => {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
};
const hearts = (parent, x, y, n = 6, set = ['❤️', '🩷', '💙', '✨']) => {
  for (let i = 0; i < n; i++) {
    const h = document.createElement('span'); h.className = 'heart';
    h.textContent = set[Math.random() * set.length | 0];
    h.style.left = (x + (Math.random() - .5) * 60) + 'px'; h.style.top = (y + (Math.random() - .5) * 30) + 'px';
    h.style.animationDelay = (i * 90) + 'ms';
    parent.appendChild(h); setTimeout(() => h.remove(), 2000 + i * 90);
  }
};

// ---------- The sign lights up, word by word, with a stutter ----------
function lightSign() {
  const words = [...document.querySelectorAll('.word')];
  if (calm) { words.forEach(w => w.classList.add('on')); return; }
  const flicker = (el, steps, done) => {
    let i = 0;
    const tick = () => {
      el.classList.toggle('on', i % 2 === 0);
      if (++i < steps.length) setTimeout(tick, steps[i]); else { el.classList.add('on'); done && done(); }
    };
    setTimeout(tick, steps[0]);
  };
  flicker(words[0], [700, 70, 90, 60, 160], () =>
    flicker(words[1], [120, 50, 220, 60, 80, 40], () =>
      flicker(words[2], [200, 90, 60, 300, 70], () => words[2].classList.add('buzz'))));
}

// ---------- Pixel rain over the city, blue and pink ----------
function rain() {
  if (calm) return;
  const hero = document.querySelector('.hero');
  const c = document.getElementById('rain'), g = c.getContext('2d');
  const colors = ['#48E5FF', '#FF5FB8', '#CFC6FF'];
  let drops = [], visible = true, running = false, W = 0, H = 0;
  const drop = any => ({
    x: Math.random() * (W + 60) - 60, y: any ? Math.random() * H : -10 - Math.random() * 40,
    l: 4 + Math.random() * 9, v: 2.2 + Math.random() * 3.2,
    a: .12 + Math.random() * .35, c: colors[Math.random() * colors.length | 0],
  });
  const size = () => {
    const r = hero.getBoundingClientRect();
    W = c.width = Math.round(r.width / 2); H = c.height = Math.round(r.height / 2); // half resolution : chunky pixels
    drops = Array.from({ length: Math.round(W * H / 900) }, () => drop(true));
  };
  const frame = () => {
    if (!visible) { running = false; return; }
    g.clearRect(0, 0, W, H);
    for (const d of drops) {
      g.globalAlpha = d.a; g.fillStyle = d.c;
      for (let k = 0; k < d.l; k++) g.fillRect(Math.round(d.x - k * .35), Math.round(d.y - k), 1, 1);
      d.y += d.v; d.x += d.v * .35;
      if (d.y - d.l > H) Object.assign(d, drop(false));
    }
    requestAnimationFrame(frame);
  };
  const start = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  size(); addEventListener('resize', size);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(hero);
  start();
}

// ---------- The lab's window in the city picture becomes a door ----------
function portal() {
  const img = document.querySelector('.city img'), door = document.querySelector('.portal');
  // the lit window of the rooftop lab, in % of the city picture
  const box = { x: .113, y: .548, w: .131, h: .167 };
  const place = () => {
    const W = img.clientWidth, H = img.clientHeight, iw = img.naturalWidth || 4096, ih = img.naturalHeight || 2336;
    const s = Math.max(W / iw, H / ih), dx = (W - iw * s) * .5, dy = (H - ih * s) * .6;
    door.style.setProperty('--l', (dx + box.x * iw * s) + 'px');
    door.style.setProperty('--t', (dy + box.y * ih * s) + 'px');
    door.style.setProperty('--pw', (box.w * iw * s) + 'px');
    door.style.setProperty('--ph', (box.h * ih * s) + 'px');
  };
  img.complete ? place() : img.addEventListener('load', place);
  addEventListener('resize', place);
}

// ---------- Teleport : outside to inside, with a glitch ----------
function teleport() {
  const tp = document.getElementById('tp'), cv = tp.querySelector('canvas'), g = cv.getContext('2d');
  const slices = tp.querySelector('.tp-slices');
  const scene = document.getElementById('scene');
  let busy = false;
  const noise = until => {
    cv.width = 160; cv.height = 90;
    const img = g.createImageData(160, 90), pal = [[11, 8, 32], [72, 229, 255], [255, 95, 184], [242, 237, 255], [30, 20, 70]];
    const step = () => {
      for (let i = 0; i < img.data.length; i += 4) {
        const c = Math.random() < .55 ? pal[0] : pal[Math.random() * pal.length | 0];
        img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      slices.innerHTML = '';
      for (let k = 0; k < 7; k++) {
        const s = document.createElement('i');
        s.style.top = Math.random() * 100 + '%'; s.style.height = (1 + Math.random() * 6) + '%';
        s.style.background = ['#48E5FF', '#FF5FB8', '#ffffff'][k % 3]; s.style.opacity = .25 + Math.random() * .5;
        s.style.transform = `translateX(${(Math.random() - .5) * 20}%)`;
        slices.appendChild(s);
      }
      if (performance.now() < until) requestAnimationFrame(step); else slices.innerHTML = '';
    };
    step();
  };
  const go = hash => {
    const target = document.querySelector(hash);
    if (!target) return;
    if (calm || busy) { target.scrollIntoView(); return; }
    busy = true;
    PNL.zap();
    tp.querySelector('.tp-text').textContent = hash === '#apps' ? 'LOADING APPS' : hash === '#top' ? 'GOING OUTSIDE' : 'TELEPORTING';
    tp.classList.remove('go'); void tp.offsetWidth; tp.classList.add('go');
    document.body.classList.add('tp-out');
    noise(performance.now() + 850);
    setTimeout(() => {
      document.body.classList.remove('tp-out');
      document.documentElement.style.scrollBehavior = 'auto';
      target.scrollIntoView();
      document.documentElement.style.scrollBehavior = '';
      scene.classList.add('on');
      document.body.classList.add('tp-in');
    }, 450);
    setTimeout(() => { tp.classList.remove('go'); }, 950);
    setTimeout(() => { document.body.classList.remove('tp-in'); busy = false; }, 1500);
  };
  document.querySelectorAll('[data-tp]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.getAttribute('href')); }));
  PNL.teleport = go;
}

// ---------- The lab : it tunes in like an old TV, and every object does something ----------
function lab() {
  const scene = document.getElementById('scene'), inner = scene.querySelector('.scene-inner');
  const room = scene.querySelector('.room'), steam = scene.querySelector('.steam'), flash = scene.querySelector('.flash');
  if (calm) scene.classList.add('on');
  else {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { scene.classList.add('on'); io.disconnect(); } }, { threshold: .25 });
    io.observe(scene);
  }
  // On a phone the room is wider than the screen : start in the middle, on the desk
  const center = () => { scene.scrollLeft = (scene.scrollWidth - scene.clientWidth) / 2; };
  center(); room.complete || room.addEventListener('load', center);

  const moods = [['', 'Mood : ours 💙🩷'], ['hue-rotate(-35deg) saturate(1.2)', 'Mood : deep blue'], ['hue-rotate(40deg) saturate(1.35)', 'Mood : hot pink'], ['brightness(.35) saturate(.6)', 'Mood : power cut. Only the screens stay on.']];
  let mood = 0;
  const coffee = ["Ada's coffee. Black, no sugar. Hands off ☕", "Still hot. It's always 3 a.m. in here.", 'Someone stole a sip. Again. ❤️'];
  let sip = 0;

  const acts = {
    // a monitor shows its own app, big, in the CRT box
    app: (b) => { PNL.glitch(inner); openApp(document.getElementById('app-' + b.dataset.app)); },
    snake: () => openCrt('Neon Snake', PNL.snake),
    morse: () => openCrt('Morse Signal', PNL.morse),
    coffee: () => { steam.classList.add('hot'); setTimeout(() => steam.classList.remove('hot'), 3000); toast(coffee[sip++ % coffee.length]); PNL.beep(300, 60, .03, 'sine'); },
    swarm: () => openCrt('Neon Swarm', PNL.swarm),
    glitch: () => {
      document.body.classList.add('meltdown'); PNL.zap();
      setTimeout(() => document.body.classList.remove('meltdown'), 1200);
      setTimeout(() => toast("Told you not to touch it 😂"), 700);
    },
    lamp: () => { mood = (mood + 1) % moods.length; room.style.filter = moods[mood][0]; toast(moods[mood][1]); PNL.beep(440 + mood * 110, 120, .04, 'triangle'); },
    cat: (b, e) => {
      const r = inner.getBoundingClientRect();
      hearts(inner, e.clientX - r.left, e.clientY - r.top, 7);
      toast('Prrrrr… Don’t wake the lab cat. 🐈‍⬛');
      [0, 70, 140, 210].forEach(t => setTimeout(() => PNL.beep(45 + Math.random() * 10, 60, .05, 'sawtooth'), t));
    },
    blocks: () => openCrt('Neon Blocks', PNL.blocks),
    arkaneon: () => openCrt('Arkaneon', PNL.arkaneon),
    flipper: () => openCrt('Neon Flipper', PNL.flipper),
    // the window takes you back outside, with a flash of lightning on the way
    storm: () => {
      flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
      setTimeout(() => PNL.teleport('#top'), 350);
    },
  };
  scene.querySelectorAll('.spot').forEach(b => b.addEventListener('click', e => { const f = acts[b.dataset.act]; f && f(b, e); }));
}

// ---------- The CRT box : one window for the games and the big pictures ----------
let stopGame = null;
function openCrt(title, render, big = false) {
  const d = document.getElementById('crt');
  d.querySelector('.crt-title').textContent = title;
  d.classList.toggle('big', big);
  // a game gets the volume knob and the big screen ; a picture doesn't need them
  d.classList.toggle('game', GAMES.includes(render));
  stopGame && stopGame(); stopGame = render(d.querySelector('.crt-body')) || null;
  if (!d.open) d.showModal();
}
const GAMES = [PNL.snake, PNL.morse, PNL.swarm, PNL.blocks, PNL.arkaneon, PNL.flipper];
function crtBox() {
  const d = document.getElementById('crt'), box = d.querySelector('.crt-in');
  d.querySelector('.crt-close').onclick = () => d.close();
  d.addEventListener('click', e => { if (e.target === d) d.close(); });

  // ----- the volume knob : one volume for every game, kept on this computer -----
  const range = d.querySelector('.vol-range'), num = d.querySelector('.vol-num'), mute = d.querySelector('.vol-mute'), vol = d.querySelector('.vol');
  let before = PNL.vol || 1;                      // where the sound comes back after a mute
  const showVol = () => {
    const p = Math.round(PNL.vol * 100);
    range.value = p; num.textContent = p; range.style.setProperty('--p', p + '%');
    vol.classList.toggle('off', p === 0); vol.classList.toggle('low', p > 0 && p < 50);
  };
  const setVol = v => { if (v > 0) before = v; PNL.setVol(v); showVol(); };
  range.addEventListener('input', () => setVol(range.value / 100));
  // the keys go back to the game as soon as the knob is let go
  const back = () => d.querySelector('.crt-body').focus({ preventScroll: true });
  range.addEventListener('change', () => { back(); PNL.beep(660, 70); });
  range.addEventListener('keydown', e => e.preventDefault());
  mute.onclick = () => { setVol(PNL.vol ? 0 : before); back(); PNL.beep(660, 70); };
  showVol();

  // ----- the big screen : the game alone on the whole screen (or the whole page, where a phone says no) -----
  const full = d.querySelector('.crt-full');
  const canFull = !!(box.requestFullscreen && document.fullscreenEnabled);
  const isBig = () => document.fullscreenElement === box || d.classList.contains('max');
  const showBig = () => { const on = isBig(); full.classList.toggle('on', on); full.setAttribute('aria-pressed', String(on)); };
  const toggleBig = () => {
    if (document.fullscreenElement === box) document.exitFullscreen();
    else if (d.classList.contains('max')) d.classList.remove('max');
    else if (canFull) {
      // a browser that says no, or never answers : the game takes the whole page instead
      const page = () => { if (d.open && document.fullscreenElement !== box) { d.classList.add('max'); showBig(); } };
      box.requestFullscreen().catch(page); setTimeout(page, 500);
    }
    else d.classList.add('max');
    showBig(); back();
  };
  full.onclick = toggleBig;
  // what sits above the canvas (the title bar, the score line) : the style sheet gives the canvas all the rest
  const body = d.querySelector('.crt-body');
  const measure = () => {
    const cv = body.querySelector('canvas'); if (!cv || !d.open) return;
    // counted with offsets, not with what the eye sees : the box may be in the middle of its opening animation
    let top = 0;
    for (let el = cv; el && el !== box && el !== d; el = el.offsetParent) top += el.offsetTop;
    box.style.setProperty('--top', Math.ceil(top) + 'px');
  };
  new MutationObserver(measure).observe(body, { childList: true });
  addEventListener('resize', measure);
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement === box) d.classList.remove('max'); showBig(); measure(); });
  new MutationObserver(measure).observe(d, { attributes: true, attributeFilter: ['class', 'open'] });

  // - and + for the volume, F for the big screen. Not while a name is being typed, not in Morse (letters are answers).
  addEventListener('keydown', e => {
    if (!d.open || !d.classList.contains('game') || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === '-' || e.key === '_') { setVol(PNL.vol - .1); PNL.beep(520, 60); }
    else if (e.key === '+' || e.key === '=') { setVol(PNL.vol + .1); PNL.beep(780, 60); }
    else if ((e.key === 'f' || e.key === 'F') && !e.repeat && !d.querySelector('[data-letter]')) toggleBig();
  });

  // the close event comes a moment later : if the box was opened again meanwhile, keep the new game
  d.addEventListener('close', () => {
    if (d.open) return;
    if (document.fullscreenElement === box) document.exitFullscreen();
    d.classList.remove('max'); showBig();
    stopGame && stopGame(); stopGame = null; d.querySelector('.crt-body').innerHTML = '';
  });
}

// ---------- One app, big, alone : its picture, its themes and views, its words ----------
const shotFile = (name, themes, views, theme, view) => 'assets/img/themes/' + (themes.length
  ? `${name}-${theme}${views[view].file ? '-' + views[view].file : ''}.png`
  : `${views[view].file}.png`);
function openApp(card) {
  const name = card.dataset.app;
  const themes = card.dataset.themes ? card.dataset.themes.split('|') : [];
  const views = (card.dataset.views || '').split('|').filter(Boolean).map(v => { const [label, file] = v.split(':'); return { label, file }; });
  // start on what the card shows right now
  let theme = card.querySelector('.chip[data-theme][aria-pressed="true"]')?.dataset.theme || themes[0] || null;
  let view = +(card.querySelector('.chip[data-view][aria-pressed="true"]')?.dataset.view || 0);
  openCrt(card.querySelector('h3').textContent, body => {
    // the long story of the app lives in its <template class="more">
    const more = card.querySelector('template.more');
    body.innerHTML = `<img class="big-shot" alt=""><div class="switcher"></div><div class="app-text">${more ? more.innerHTML : card.querySelector('.about').innerHTML}</div>`;
    const img = body.querySelector('.big-shot'), bar = body.querySelector('.switcher');
    const paint = () => {
      img.src = shotFile(name, themes, views, theme, view);
      img.alt = card.querySelector('.shot').alt;
      bar.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.theme ? c.dataset.theme === theme : +c.dataset.view === view)));
    };
    const group = (items, make) => { const g = document.createElement('div'); g.className = 'chips'; items.forEach((it, i) => g.appendChild(make(it, i))); bar.appendChild(g); };
    if (views.length > 1) group(views, (v, i) => {
      const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.textContent = v.label; b.dataset.view = i;
      b.onclick = () => { view = i; paint(); PNL.glitch(img); }; return b;
    });
    if (themes.length) group(themes, t => {
      const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.dataset.theme = t;
      b.style.setProperty('--accent', ACCENT[t]); b.innerHTML = `<span class="dot" style="--c:${ACCENT[t]}"></span>${t}`;
      b.onclick = () => { theme = t; paint(); PNL.glitch(img); }; return b;
    });
    body.style.setProperty('--tone', getComputedStyle(card).getPropertyValue('--tone'));
    paint();
  }, true);
}

// ---------- The top bar turns solid, the neon cable fills ----------
function bars() {
  const top = document.querySelector('.top'), cable = document.querySelector('.cable');
  const set = () => {
    top.classList.toggle('solid', scrollY > 40);
    const max = document.documentElement.scrollHeight - innerHeight;
    cable.style.setProperty('--progress', max > 0 ? (scrollY / max).toFixed(4) : 0);
  };
  addEventListener('scroll', set, { passive: true }); set();
}

// ---------- Our names, blinked in Morse by a little LED ----------
function morseLed() {
  const led = document.querySelector('.foot .led');
  const code = document.querySelector('.foot .code').textContent;
  if (calm) { led.classList.add('on'); return; }
  const u = 160, seq = [];
  for (const ch of code) {
    if (ch === '.') seq.push([1, u], [0, u]);
    else if (ch === '-') seq.push([1, 3 * u], [0, u]);
    else if (ch === ' ' || ch === '/') seq.push([0, 2 * u]);
  }
  seq.push([0, 14 * u]);
  let i = 0;
  const step = () => { const [on, ms] = seq[i]; led.classList.toggle('on', !!on); i = (i + 1) % seq.length; setTimeout(step, ms); };
  step();
}

// ---------- The app cards : themes, views, a channel-switch, and a bigger look ----------
const ACCENT = {
  neon: '#FF5FB8', expanse: '#5FD7FF', lcars: '#FF9900', borg: '#39FF6A',
  slate: '#88C0D0', soft: '#B4532A', daylight: '#0A7BD6',
};
function cards() {
  const all = [...document.querySelectorAll('.card')];
  all.forEach(app => {
    const name = app.dataset.app;
    const themes = app.dataset.themes ? app.dataset.themes.split('|') : [];
    const views = (app.dataset.views || '').split('|').filter(Boolean).map(v => { const [label, file] = v.split(':'); return { label, file }; });
    const screen = app.querySelector('.screen'), shot = screen.querySelector('.shot');
    let theme = themes[0] || null, view = 0, touched = false, busy = false, hover = false;

    const file = () => themes.length ? `${name}-${theme}${views[view].file ? '-' + views[view].file : ''}.png` : `${views[view].file}.png`;
    const paint = () => {
      app.style.setProperty('--frame', theme ? ACCENT[theme] : '');
      app.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.theme ? c.dataset.theme === theme : +c.dataset.view === view)));
    };
    const show = () => {
      const src = 'assets/img/themes/' + file();
      paint();
      if (calm || !app.classList.contains('ready')) { shot.src = src; return; }
      if (busy) return; busy = true;
      const next = new Image(); next.className = 'next'; next.alt = ''; next.src = src;
      next.onload = () => {
        screen.appendChild(next); void next.offsetWidth; next.classList.add('in');
        next.addEventListener('animationend', () => { shot.src = src; shot.onload = () => { next.remove(); busy = false; }; }, { once: true });
      };
      next.onerror = () => { busy = false; };
    };

    const bar = document.createElement('div'); bar.className = 'switcher';
    const group = (label, items, make) => { const g = document.createElement('div'); g.className = 'chips'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', label); items.forEach((it, i) => g.appendChild(make(it, i))); bar.appendChild(g); };
    if (views.length > 1) group('View', views, (v, i) => {
      const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.textContent = v.label; b.dataset.view = i;
      b.onclick = () => { touched = true; if (view !== i) { view = i; show(); } }; return b;
    });
    if (themes.length) group('Theme', themes, t => {
      const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.dataset.theme = t;
      b.style.setProperty('--accent', ACCENT[t]); b.innerHTML = `<span class="dot" style="--c:${ACCENT[t]}"></span>${t}`;
      b.onclick = () => { touched = true; if (theme !== t) { theme = t; show(); } }; return b;
    });
    if (bar.children.length) app.querySelector('.screen-wrap').appendChild(bar);
    paint();

    // Load every picture early so the switches are instant
    (themes.length ? themes : [null]).forEach(t => views.forEach(v => {
      new Image().src = 'assets/img/themes/' + (t ? `${name}-${t}${v.file ? '-' + v.file : ''}.png` : `${v.file}.png`);
    }));

    shot.addEventListener('animationend', e => { if (e.animationName === 'crt') app.classList.add('ready'); });
    screen.addEventListener('pointerenter', () => hover = true);
    screen.addEventListener('pointerleave', () => hover = false);
    // A click on the screen opens it big, in the CRT box
    screen.addEventListener('click', () => openApp(app));
    app.querySelector('.more-btn')?.addEventListener('click', () => openApp(app));

    // Until someone picks one, the themes take turns on their own
    if (themes.length > 1 && !calm) setInterval(() => {
      if (touched || hover || busy || !app.classList.contains('ready') || document.hidden) return;
      const r = app.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      theme = themes[(themes.indexOf(theme) + 1) % themes.length]; show();
    }, 3400);
  });

  // The screens power on one after the other when the cards come into view
  if (calm) { all.forEach(a => a.classList.add('lit', 'ready')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const i = all.indexOf(e.target);
    setTimeout(() => e.target.classList.add('lit'), (i % 3) * 180);
    io.unobserve(e.target);
  }), { threshold: .3 });
  all.forEach(a => io.observe(a));
}

// ---------- Everything you click stutters a little ----------
function clickGlitch() {
  // after the click, never on the press : the click must land first
  document.addEventListener('click', e => {
    const el = e.target.closest('.button, .chip, .card .screen, .links a, .brand, .choices button');
    if (el) PNL.glitch(el);
  });
}

// ---------- A secret, for the ones who know the code ----------
function konami() {
  const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let i = 0;
  addEventListener('keydown', e => {
    if (document.getElementById('crt').open) return;
    i = e.key === code[i] || e.key.toLowerCase() === code[i] ? i + 1 : (e.key === code[0] ? 1 : 0);
    if (i === code.length) {
      i = 0;
      for (let k = 0; k < 5; k++) setTimeout(() => hearts(document.body, Math.random() * innerWidth, scrollY + innerHeight * (.4 + Math.random() * .4), 6), k * 200);
      toast('Mel & Ada were here ❤️ .. .-.. --- ...- . -.-- --- ..-', 4000);
    }
  });
}

// ---------- The menu shows where you are : outside, in the lab, or with the apps ----------
function whereAmI() {
  const links = [...document.querySelectorAll('.links a[data-tp]')];
  const spots = ['#top', '#lab', '#apps'].map(h => document.querySelector(h));
  const set = () => {
    const y = innerHeight * .4;
    let here = '#top';
    spots.forEach((el, i) => { if (el.getBoundingClientRect().top <= y) here = ['#top', '#lab', '#apps'][i]; });
    links.forEach(a => a.classList.toggle('here', a.getAttribute('href') === here));
  };
  addEventListener('scroll', set, { passive: true }); set();
}

whereAmI(); lightSign(); rain(); portal(); teleport(); lab(); crtBox(); bars(); morseLed(); cards(); clickGlitch(); konami();
