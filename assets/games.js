// Pixel Neon Lab : the little games hidden in the lab (Mel & Ada, 05/12/2026)
// Each game draws inside the CRT box and gives back a stop() for when the box closes.
window.PNL = window.PNL || {};

// ---------- Sound : tiny square beeps, made on the spot ----------
PNL.audio = null;
PNL.ctx = () => (PNL.audio = PNL.audio || new (window.AudioContext || window.webkitAudioContext)());
// One volume for the whole lab (Mel, 10/12/2026) : every sound goes through this knob.
// 0 to 1, kept on this computer ; the ear hears in squares, so the gain is the square of it.
PNL.master = null;
PNL.vol = (() => { let v = NaN; try { v = parseFloat(localStorage.getItem('pnl-volume')); } catch (e) { } return isFinite(v) ? Math.min(1, Math.max(0, v)) : .6; })();   // a first visit starts at 60 : kind to headphones
PNL.out = () => {
  const a = PNL.ctx();
  if (!PNL.master || PNL.master.context !== a) { PNL.master = a.createGain(); PNL.master.gain.value = PNL.vol * PNL.vol; PNL.master.connect(a.destination); }
  return PNL.master;
};
PNL.setVol = v => {
  PNL.vol = Math.min(1, Math.max(0, Math.round(v * 20) / 20));
  try { localStorage.setItem('pnl-volume', PNL.vol); } catch (e) { }
  if (PNL.master) PNL.master.gain.value = PNL.vol * PNL.vol;
  return PNL.vol;
};
PNL.beep = (freq = 660, ms = 80, vol = .05, type = 'square') => {
  try {
    const a = PNL.ctx(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + ms / 1000);
    o.connect(g).connect(PNL.out()); o.start(); o.stop(a.currentTime + ms / 1000 + .02);
  } catch (e) { /* no sound, no problem */ }
};
PNL.zap = () => { // the teleport sound : a falling sweep
  try {
    const a = PNL.ctx(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(90, t + .7);
    g.gain.setValueAtTime(.04, t); g.gain.exponentialRampToValueAtTime(.0001, t + .8);
    o.connect(g).connect(PNL.out()); o.start(); o.stop(t + .85);
  } catch (e) { }
};

// ---------- Neon Snake ----------
PNL.snake = body => {
  body.innerHTML = `
    <div class="score"><span>Score <b class="s">0</b></span><span>Best <b class="b">0</b></span></div>
    <canvas class="game-canvas" tabindex="0" aria-label="Neon Snake"></canvas>
    <div class="pad-btns"><button class="u" data-d="0,-1">▲</button><button class="l" data-d="-1,0">◀</button><button class="d" data-d="0,1">▼</button><button class="r" data-d="1,0">▶</button></div>
    <p class="hint">Arrows, WASD or a controller. Swipe on a phone. Eat the blue pixels. <b class="mute-hint"></b></p>
    ${PNL.hs.slot('snake')}`;
  const cv = body.querySelector('canvas'), CW = 480, CH = 320, g = PNL.hidpi(cv, CW, CH);
  const bg = PNL.bg('assets/img/games/snake-bg.jpg'), t0 = performance.now();
  const sEl = body.querySelector('.s'), bEl = body.querySelector('.b');
  const C = 16, W = CW / C, H = CH / C;
  let best = +localStorage.getItem('pnl-snake-best') || 0; bEl.textContent = best;
  let snake, dir, queue, food, score, alive, started, timer, speed;
  // the music : slow and calm, it starts with the game box and never speeds up
  // four calm songs : every game starts on the next one, and the song turns every 8 pixels eaten
  let games = 0;
  const chip = new PNL.Chip(PNL.track('snake', 0));
  chip.setMuted(localStorage.getItem('pnl-music-off') === '1');
  const muteHint = body.querySelector('.mute-hint');
  const showMute = () => { muteHint.textContent = chip.muted ? 'Music off (M)' : '♪ ' + chip.song.name + ' (M)'; };
  showMute();
  let pulse = 0, pulseT = performance.now();
  chip.onBeat = kind => { pulse = kind === 'kick' ? 1 : .6; };
  chip.start();

  const reset = () => {
    snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
    dir = { x: 1, y: 0 }; queue = []; score = 0; speed = 130; alive = true; started = false;
    chip.setSong(PNL.track('snake', games++)); showMute();
    sEl.textContent = 0; place(); draw(); text('ARROW, START OR A');
    PNL.hs.hide(body); PNL.hs.fill(body, 'snake');
  };
  const place = () => {
    do { food = { x: Math.random() * W | 0, y: Math.random() * H | 0 }; }
    while (snake.some(p => p.x === food.x && p.y === food.y));
  };
  const text = t => {
    g.fillStyle = 'rgba(11,8,32,.7)'; g.fillRect(0, CH / 2 - 22, CW, 44);
    g.font = '700 18px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff'; g.shadowColor = '#FF5FB8'; g.shadowBlur = 12;
    g.fillText(t, CW / 2, CH / 2); g.shadowBlur = 0;
  };
  const draw = () => {
    PNL.drawBg(g, bg, CW, CH, performance.now() - t0, 0, .74);
    // a light grid, one square per step of the snake
    g.strokeStyle = 'rgba(72,229,255,.09)'; g.lineWidth = 1; g.beginPath();
    for (let x = 1; x < W; x++) { g.moveTo(x * C + .5, 0); g.lineTo(x * C + .5, CH); }
    for (let y = 1; y < H; y++) { g.moveTo(0, y * C + .5); g.lineTo(CW, y * C + .5); }
    g.stroke();
    const blink = (Date.now() / 250 | 0) % 2;
    PNL.tile(g, food.x * C + 2, food.y * C + 2, C - 4, C - 4, '#00F0FF', 16, blink ? .6 : .1);
    const now = performance.now(); pulse *= Math.pow(.9, (now - pulseT) / 16); pulseT = now;
    snake.forEach((p, i) => PNL.tile(g, p.x * C + 1, p.y * C + 1, C - 2, C - 2, i ? '#FF1FD1' : '#FF8FE8', (i ? 8 : 14) + 10 * pulse, i ? pulse * .4 : .4 + pulse * .4));
  };
  const tick = () => {
    if (queue.length) dir = queue.shift();
    const h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (h.x < 0 || h.y < 0 || h.x >= W || h.y >= H || snake.some(p => p.x === h.x && p.y === h.y)) return over();
    snake.unshift(h);
    if (h.x === food.x && h.y === food.y) {
      score++; sEl.textContent = score; place();
      { const ch = chip.song.chordNow(chip); chip.tone('triangle', ch[score % 4] + 12, chip.a.currentTime + .01, .35, .12, .5); }
      if (score % 8 === 0 && chip.setSong(PNL.track('snake', games - 1 + score / 8))) showMute();
      speed = Math.max(60, 130 - score * 3); clearInterval(timer); timer = setInterval(tick, speed);
    } else snake.pop();
    draw();
  };
  const over = () => {
    alive = false; clearInterval(timer);
    chip.tone('triangle', 50, chip.a.currentTime, .6, .2, .4); chip.tone('triangle', 45, chip.a.currentTime + .18, .9, .2, .4);
    if (score > best) { best = score; localStorage.setItem('pnl-snake-best', best); bEl.textContent = best; }
    draw(); text(score > 0 && score === best ? 'NEW BEST ! ' + score : 'GAME OVER · START TO PLAY');
    PNL.glitch && PNL.glitch(cv);
    PNL.hs.over(body, cv, 'snake', score, 'Start, A, Enter or an arrow to play again');
  };
  const turn = (x, y) => {
    if (!alive) { if (PNL.hs.busy()) return; reset(); }
    if (queue.length >= 2) return;               // never more than two turns waiting : no lag
    const last = queue[queue.length - 1] || dir;
    if (x === -last.x && y === -last.y) return;
    if (x === last.x && y === last.y) return;
    queue.push({ x, y });
    if (!started) { started = true; timer = setInterval(tick, speed); }
  };
  const keys = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], z: [0, -1], q: [-1, 0] };
  const onKey = e => {
    if (e.key === 'm' || e.key === 'M') { chip.setMuted(!chip.muted); showMute(); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); return; }
    const k = keys[e.key] || keys[e.key.toLowerCase?.()]; if (k) { e.preventDefault(); turn(...k); }
  };
  addEventListener('keydown', onKey);
  const PADDIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  // Start or A (Enter or Space on the keyboard) : go, or play again after a game over
  const go = () => { if (!alive && PNL.hs.busy()) return; if (!alive) reset(); if (!started) { started = true; timer = setInterval(tick, speed); } };
  const stopPad = PNL.pad.listen(k => { if (PADDIR[k]) turn(...PADDIR[k]); else if (k === 'start' || k === 'a') go(); });
  body.querySelectorAll('.pad-btns button').forEach(b => b.onclick = () => turn(...b.dataset.d.split(',').map(Number)));
  let sx = 0, sy = 0;
  cv.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  cv.addEventListener('pointerup', e => {
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    Math.abs(dx) > Math.abs(dy) ? turn(Math.sign(dx), 0) : turn(0, Math.sign(dy));
  });
  const blink = setInterval(() => { draw(); if (!alive || !started) text(alive ? 'ARROW, START OR A' : (score > 0 && score === best ? 'NEW BEST ! ' + score : 'GAME OVER · START TO PLAY')); }, 60);
  PNL._snake = () => ({ dir: [dir.x, dir.y], waiting: queue.length, head: [snake[0].x, snake[0].y], alive, started });
  // what a player sees on the screen, as copies (Ada plays it from POUR ADA/Outils/ada-joue-tout.js, read only)
  PNL._snakeView = () => ({ W, H, body: snake.map(p => [p.x, p.y]), food: [food.x, food.y], score, alive, started });
  reset(); cv.focus();
  return () => { clearInterval(timer); clearInterval(blink); stopPad(); chip.stop(); removeEventListener('keydown', onKey); };
};

// ---------- Morse Signal : read the blinking light ----------
PNL.MORSE = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
};
PNL.morse = body => {
  const pretty = code => code.replace(/\./g, '•').replace(/-/g, '▬').split('').join(' ');
  // First the rules, so nobody is lost
  body.innerHTML = `
    <div class="howto">
      <p class="howto-title">How to play</p>
      <ol>
        <li>The light blinks one letter in Morse code.</li>
        <li>A short blink is a dot <b>•</b>, a long blink is a dash <b>▬</b>. They show up under the light as it blinks.</li>
        <li>Each button shows a letter and its code. Click the one that matches.</li>
        <li>Missed it? Press <b>Blink it again</b>. Keep a streak going!</li>
      </ol>
      <label class="hard"><input type="checkbox"> Hard mode : hide the codes on the buttons</label>
      <button class="button start" type="button">Start</button>
      <p class="pad-hint">or press Start or A on your controller</p>
    </div>`;
  let stop = () => {};
  const stopWait = PNL.padStart(body);
  body.querySelector('.start').onclick = () => {
    stopWait();
    const hard = body.querySelector('.hard input').checked;
    stop = game(hard);
  };
  return () => { stopWait(); stop(); };

  function game(hard) {
    body.innerHTML = `
      <div class="score"><span>Streak <b class="s">0</b></span><span>Best <b class="b">0</b></span></div>
      <div class="big-led" aria-hidden="true"></div>
      <p class="code-line" aria-live="polite"></p>
      <div class="choices${hard ? ' hard' : ''}"></div>
      <div><button class="button small-btn again" type="button">Blink it again</button></div>
      <p class="hint">Match the blinks to a button. You can also type the letter.</p>`;
    const led = body.querySelector('.big-led'), line = body.querySelector('.code-line'), box = body.querySelector('.choices');
    const sEl = body.querySelector('.s'), bEl = body.querySelector('.b');
    const key = hard ? 'pnl-morse-best-hard' : 'pnl-morse-best';
    let best = +localStorage.getItem(key) || 0; bEl.textContent = best;
    let streak = 0, letter = '', playing = 0, done = false, timers = [];
    const L = Object.keys(PNL.MORSE);
    // Our letters come up more often : M, E, L, A, D
    const pick = () => Math.random() < .35 ? 'MELAD'[Math.random() * 5 | 0] : L[Math.random() * L.length | 0];

    const play = () => {
      timers.forEach(clearTimeout); timers = []; led.classList.remove('on'); line.textContent = '';
      const u = 170; let t = 400; const id = ++playing; let shown = '';
      for (const ch of PNL.MORSE[letter]) {
        const len = ch === '.' ? u : 3 * u;
        timers.push(setTimeout(() => { if (id !== playing) return; led.classList.add('on'); PNL.beep(620, len, .05, 'sine'); }, t));
        timers.push(setTimeout(() => {
          if (id !== playing) return;
          led.classList.remove('on');
          shown += ch; line.textContent = pretty(shown); // what you just saw, written down
        }, t + len));
        t += len + u;
      }
    };
    const round = () => {
      done = false; letter = pick();
      const opts = new Set([letter]); while (opts.size < 4) opts.add(L[Math.random() * L.length | 0]);
      box.innerHTML = '';
      [...opts].sort(() => Math.random() - .5).forEach(o => {
        const b = document.createElement('button'); b.type = 'button'; b.dataset.letter = o;
        b.innerHTML = `<span class="l">${o}</span><span class="m">${pretty(PNL.MORSE[o])}</span>`;
        b.onclick = () => answer(o); box.appendChild(b);
      });
      play();
    };
    const answer = o => {
      if (done) return; done = true; playing++;
      const good = o === letter;
      box.querySelectorAll('button').forEach(b => { if (b.dataset.letter === letter) b.classList.add('good'); else if (b.dataset.letter === o) b.classList.add('bad'); });
      line.textContent = `${letter}  =  ${pretty(PNL.MORSE[letter])}`;
      if (good) {
        streak++; PNL.beep(990, 90); setTimeout(() => PNL.beep(1320, 120), 90);
        if (streak > best) { best = streak; localStorage.setItem(key, best); bEl.textContent = best; }
      } else { streak = 0; PNL.beep(160, 260, .06, 'sawtooth'); PNL.glitch && PNL.glitch(led); }
      sEl.textContent = streak;
      timers.push(setTimeout(round, good ? 1000 : 2000));
    };
    const onKey = e => {
      const k = (e.key || '').toUpperCase();
      if (k.length === 1 && box.querySelector(`button[data-letter="${k}"]`)) answer(k);
    };
    addEventListener('keydown', onKey);
    body.querySelector('.again').onclick = () => { if (!done) play(); };
    setTimeout(round, 300);
    return () => { playing++; timers.forEach(clearTimeout); removeEventListener('keydown', onKey); };
  }
};

// =====================================================================
// The controller : any pad the browser sees. With Pixel Neon Switch Pro 2
// running, the Switch 2 Pro Controller shows up as an Xbox pad and plays here.
// =====================================================================
PNL.pad = {
  // the pads to read : the ones with the standard layout if there are any (an Xbox pad, our Switch app),
  // so a second odd device can't hold a direction down by itself
  pads() {
    const all = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const std = all.filter(p => p.mapping === 'standard');
    return std.length ? std : all;
  },
  // what is pressed right now. The stick counts only in its main direction, with a dead zone,
  // so a slightly diagonal stick never sends two directions at once.
  state(opts = {}) {
    const on = {}, MAP = { 0: 'a', 1: 'b', 2: 'x', 3: 'y', 4: 'lb', 5: 'rb', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
    for (const p of PNL.pad.pads()) {
      for (const [i, name] of Object.entries(MAP)) if (p.buttons[i] && p.buttons[i].pressed) on[name] = 1;
      const [x = 0, y = 0] = p.axes;
      if (Math.max(Math.abs(x), Math.abs(y)) > .55) {
        if (Math.abs(x) > Math.abs(y)) on[x < 0 ? 'left' : 'right'] = 1;
        else if (y > 0) on.down = 1;
        else if (opts.stickUp !== false) on.up = 1;     // Neon Blocks says no : up drops the piece, only the d-pad may do that
      }
    }
    return on;
  },
  // listen(handler, { repeat }) : handler('left'|'right'|'up'|'down'|'a'|'b'|'x'|'y'|'start'|'lb'|'rb').
  // By default one call per press ; with repeat, held directions repeat (a short wait, then fast).
  listen(handler, opts = {}) {
    const held = {}, REPEAT = opts.repeat ? { left: 1, right: 1, down: 1 } : {};
    let raf = 0;
    const poll = now => {
      const on = PNL.pad.state();
      for (const name of new Set([...Object.keys(on), ...Object.keys(held)])) {
        if (on[name] && !held[name]) { held[name] = now + 170; handler(name); }
        else if (on[name] && REPEAT[name] && now >= held[name]) { held[name] = now + 55; handler(name); }
        else if (!on[name]) delete held[name];
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  },
};
// the rules screens : Start or A on the controller presses the Start button.
// The press is swallowed by the new game (it starts with what is already held), so it never turns a piece by accident.
PNL.padStart = body => PNL.pad.listen(k => {
  if (k !== 'start' && k !== 'a') return;
  const b = body.querySelector('.start'); if (b) b.click();
});
addEventListener('gamepadconnected', e => {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = '🎮 Controller connected. It works in our games!';
  t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3000);
});

// =====================================================================
// A tiny chiptune machine : square lead, triangle bass, noise drums.
// It plays a song step by step, a little ahead of time, and tells the game
// when a kick or a snare lands so the blocks can light up on the beat.
// =====================================================================
PNL.midi = m => 440 * Math.pow(2, (m - 69) / 12);
PNL.Chip = class {
  constructor(song) {
    this.song = song; this.a = PNL.ctx(); this.bpm = song.bpm; this.level = 1;
    this.out = this.a.createGain(); this.out.connect(PNL.out());
    this.setMuted(localStorage.getItem('pnl-music-off') === '1');
    this.step = 0; this.timer = null; this.onBeat = null;
    const n = this.a.sampleRate * .3, buf = this.a.createBuffer(1, n, this.a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    // an echo for the dreamy parts : a delay that feeds itself a little, gently filtered
    this.echo = this.a.createDelay(1); this.echo.delayTime.value = .36;
    const fb = this.a.createGain(), lp = this.a.createBiquadFilter();
    fb.gain.value = .38; lp.type = 'lowpass'; lp.frequency.value = 2400;
    this.echo.connect(lp).connect(fb).connect(this.echo); lp.connect(this.out);
  }
  get stepDur() { return 60 / this.bpm / 4; }
  setMuted(m) { this.muted = m; this.out.gain.value = m ? 0 : .55; localStorage.setItem('pnl-music-off', m ? '1' : '0'); }
  start() {
    if (this.timer) return;
    this.a.resume(); this.next = this.a.currentTime + .08;
    this.timer = setInterval(() => {
      while (this.next < this.a.currentTime + .12) {
        this.song.play(this, this.step, this.next);
        this.next += this.stepDur; this.step = (this.step + 1) % (this.song.bars * 16);
      }
    }, 25);
  }
  stop() { clearInterval(this.timer); this.timer = null; }
  // another song (a new level) : it starts on its first bar, at its own tempo ; the game may push the tempo after
  setSong(song) { if (!song || song === this.song) return false; this.song = song; this.step = 0; this.bpm = song.bpm; return true; }
  tone(type, midi, t, dur, vol, echo = 0) {
    const o = this.a.createOscillator(), g = this.a.createGain();
    o.type = type; o.frequency.value = PNL.midi(midi);
    g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur * .7);
    g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + .02);
    if (echo) { const e = this.a.createGain(); e.gain.value = echo; g.connect(e).connect(this.echo); }
  }
  // a soft pad : two saws a hair apart, a warm filter, a slow rise and a slow fade
  pad(notes, t, dur, vol = .035) {
    for (const m of notes) for (const det of [-7, 7]) {
      const o = this.a.createOscillator(), f = this.a.createBiquadFilter(), g = this.a.createGain();
      o.type = 'sawtooth'; o.frequency.value = PNL.midi(m); o.detune.value = det;
      f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1400, t + dur * .5); f.frequency.linearRampToValueAtTime(800, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .45); g.gain.setValueAtTime(vol, t + dur - .5); g.gain.linearRampToValueAtTime(.0001, t + dur + .2);
      o.connect(f).connect(g).connect(this.out); o.start(t); o.stop(t + dur + .3);
    }
  }
  hit(t, hp, vol, len) {
    const s = this.a.createBufferSource(), f = this.a.createBiquadFilter(), g = this.a.createGain();
    s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    s.connect(f).connect(g).connect(this.out); s.start(t); s.stop(t + len + .02);
  }
  kick(t) {
    const o = this.a.createOscillator(), g = this.a.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .12);
    g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.0008, t + .16);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + .18);
  }
  snare(t) { this.hit(t, 1200, .28, .13); }
  hat(t) { this.hit(t, 7000, .05, .035); }
  beat(t, kind) { setTimeout(() => this.onBeat && this.onBeat(kind), Math.max(0, (t - this.a.currentTime) * 1000)); }
  // an arpeggio in the chord that is playing right now : every line you clear sings in tune
  arp(notes, vol = .09) {
    const t = this.a.currentTime + .01, sd = this.stepDur / 2;
    notes.forEach((m, i) => this.tone('square', m, t + i * sd, sd * 1.6, vol));
  }
};

// ---------- "Midnight Stack" : Ada's song for the blocks (A minor, Am F C G) ----------
PNL.songs = PNL.songs || {};
// ---------- "Night Drive" : Ada's slow synthwave for Snake, so it calms instead of stresses (D minor, Dm7 Bbmaj7 Fmaj7 C, 84 BPM) ----------
PNL.songs.drive = {
  name: 'Night Drive', bpm: 84, bars: 8,
  roots: [38, 34, 41, 36],                                            // D2 Bb1 F2 C2
  chords: [[62, 65, 69, 72], [58, 62, 65, 69], [65, 69, 72, 76], [60, 64, 67, 72]],
  lead: [
    [[0, 74, 6], [8, 72, 2], [10, 69, 6]],
    [[0, 70, 4], [4, 69, 4], [8, 65, 8]],
    [[0, 72, 6], [6, 74, 2], [8, 76, 8]],
    [[0, 79, 4], [4, 76, 4], [8, 74, 4], [12, 72, 4]],
  ],
  chordNow(chip) { return this.chords[Math.floor(chip.step / 16) % 4]; },
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur;
    if (s === 0) chip.pad(this.chords[c], t, sd * 16);
    // a round bass that sways : on 1, on the "and" of 2, on 3
    if (s === 0 || s === 6 || s === 8) chip.tone('triangle', this.roots[c] + 12, t, sd * (s === 6 ? 2 : 5), .26);
    // a drum that doesn't hurry
    if (s === 0 || s === 8) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.hit(t, 1800, .12, .3); chip.beat(t, 'snare'); }
    if (s % 4 === 2) chip.hat(t);
    // the melody, with its echo ; the first half of the loop it waits, the pads speak alone
    if (bar >= 4) for (const [st, m, len] of this.lead[c]) if (st === s) chip.tone('triangle', m, t, len * sd * .95, .07, .5);
    // a little arpeggio that ripples in the echo
    if (s % 2 === 0) chip.tone('sine', this.chords[c][(s >> 1) % 4] + 12, t, sd * 1.5, .022, .6);
  },
};

PNL.songs.stack = {
  name: 'Midnight Stack', bpm: 116, bars: 8,
  roots: [45, 41, 48, 43],                                  // A2 F2 C3 G2
  chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]],
  lead: [                                                    // [step, midi, length in steps]
    [[0, 69, 2], [2, 72, 2], [4, 76, 3], [7, 74, 1], [8, 72, 2], [10, 71, 2], [12, 72, 4]],
    [[0, 69, 2], [2, 72, 2], [4, 77, 3], [7, 76, 1], [8, 72, 2], [10, 69, 2], [12, 65, 4]],
    [[0, 67, 2], [2, 72, 2], [4, 76, 2], [6, 79, 2], [8, 76, 2], [10, 74, 2], [12, 72, 2], [14, 74, 2]],
    [[0, 71, 2], [2, 74, 2], [4, 79, 3], [7, 74, 1], [8, 71, 4], [12, 69, 2], [14, 68, 2]],
  ],
  chordNow(chip) { return this.chords[Math.floor(chip.step / 16) % 4]; },
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur;
    const second = bar >= 4;                                 // the second half : lead an octave up, arpeggios join
    // bass : pumping eighths, root then octave
    if (s % 2 === 0) chip.tone('triangle', this.roots[c] + (s % 4 ? 12 : 0), t, sd * 1.8, .32);
    // drums
    if (s === 0 || s === 8 || (s === 10 && bar % 2)) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    if (s % 2 === 1) chip.hat(t);
    // lead
    for (const [st, m, len] of this.lead[c]) if (st === s) chip.tone('square', m + (second && c < 2 ? 12 : 0), t, len * sd * .95, .065);
    // arpeggios : in the second half, and always once the level climbs
    if (second || chip.level >= 3) chip.tone('square', this.chords[c][s % 3] + 12, t, sd * .8, .022);
  },
};

// =====================================================================
// One song per level (Mel, 10/12/2026 : « une par jeu c'est pas assez »).
// Every game keeps its own kind of music, and its playlist turns with the levels.
// A song gives : name, bpm, bars, chords (what the game sings along with), play().
// =====================================================================
PNL.playlists = {
  snake: ['drive', 'softcircuit', 'slowglow', 'pixelrain'],          // calm synthwave, never in a hurry
  blocks: ['stack', 'brick', 'cascade', 'lastline'],                 // minor keys that run, a folk dance in chiptune
  arkaneon: ['arkaneon', 'heartline', 'coinop', 'steel'],            // four on the floor, one mood per level
  swarm: ['swarm', 'loworbit', 'mothership', 'laststand'],           // marches : the swarm steps on every quarter note
};
PNL.track = (game, i) => { const l = PNL.playlists[game]; return PNL.songs[l[((Math.floor(i) % l.length) + l.length) % l.length]]; };
PNL.leadOf = (song, c, s, fn) => { for (const [st, m, len] of song.lead[c]) if (st === s) fn(m, len); };
PNL.chordNow = function (chip) { return this.chords[Math.floor(chip.step / 16) % this.chords.length]; };

// ---------- Snake 2 : "Soft Circuit" (F major, Fmaj7 Am7 Dm7 Bbmaj7, 80 BPM). Warm, a long bass, a rim instead of a snare ----------
PNL.songs.softcircuit = {
  name: 'Soft Circuit', bpm: 80, bars: 8,
  roots: [41, 45, 38, 34],
  chords: [[65, 69, 72, 76], [64, 67, 69, 72], [62, 65, 69, 72], [58, 62, 65, 69]],
  lead: [
    [[0, 72, 4], [4, 76, 4], [8, 81, 8]],
    [[0, 79, 6], [6, 76, 2], [8, 72, 8]],
    [[0, 77, 4], [4, 74, 4], [8, 72, 4], [12, 69, 4]],
    [[0, 70, 6], [6, 74, 2], [8, 77, 8]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur;
    if (s === 0) chip.pad(this.chords[c], t, sd * 16);
    if (s === 0) chip.tone('triangle', this.roots[c] + 12, t, sd * 7, .21);
    if (s === 8) chip.tone('triangle', this.roots[c] + 12, t, sd * 5, .18);
    if (s === 14) chip.tone('triangle', this.roots[c] + 19, t, sd * 2, .13);
    if (s === 0 || s === 10) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.hit(t, 2600, .07, .08); chip.beat(t, 'snare'); }
    if (s % 2 === 0) chip.hat(t);
    if (bar >= 4) PNL.leadOf(this, c, s, (m, len) => chip.tone('triangle', m, t, len * sd * .95, .07, .5));
    // a slow arpeggio going up, one note per beat
    if (s % 4 === 2) chip.tone('sine', this.chords[c][(s >> 2) % 4] + 12, t, sd * 3, .03, .6);
  },
};

// ---------- Snake 3 : "Slow Glow" (A minor, Am7 Fmaj7 Cmaj7 G6, 76 BPM). A lullaby : bells, half the drums ----------
PNL.songs.slowglow = {
  name: 'Slow Glow', bpm: 76, bars: 8,
  roots: [33, 29, 36, 31],
  chords: [[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 64]],
  lead: [
    [[0, 76, 4], [4, 72, 4], [8, 69, 8]],
    [[0, 77, 4], [4, 72, 4], [8, 69, 8]],
    [[0, 79, 4], [4, 76, 4], [8, 71, 8]],
    [[0, 74, 4], [4, 71, 4], [8, 67, 4], [12, 71, 4]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur;
    if (s === 0) chip.pad(this.chords[c], t, sd * 16, .04);
    if (s === 0 || s === 8) chip.tone('triangle', this.roots[c] + 12, t, sd * 7, .26);
    if (s === 0) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 8) { chip.hit(t, 1600, .1, .35); chip.beat(t, 'snare'); }
    if (s % 4 === 2) chip.hat(t);
    // the bells : they sing from the first bar, an octave higher the second time round
    PNL.leadOf(this, c, s, (m, len) => chip.tone('sine', m + (bar >= 4 ? 12 : 0), t, len * sd * .9, bar >= 4 ? .05 : .08, .6));
    if (bar >= 4 && s % 4 === 0) chip.tone('triangle', this.chords[c][(s >> 2) % 4], t, sd * 3.5, .05, .4);
  },
};

// ---------- Snake 4 : "Pixel Rain" (E minor, Em7 Cmaj7 G D, 88 BPM). The rain is an arpeggio that falls, drop by drop ----------
PNL.songs.pixelrain = {
  name: 'Pixel Rain', bpm: 88, bars: 8,
  roots: [28, 24, 31, 26],
  chords: [[62, 64, 67, 71], [60, 64, 67, 71], [59, 62, 67, 71], [57, 62, 66, 69]],
  lead: [
    [[0, 79, 8], [8, 76, 8]],
    [[0, 79, 6], [6, 76, 2], [8, 72, 8]],
    [[0, 74, 8], [8, 79, 8]],
    [[0, 78, 4], [4, 74, 4], [8, 69, 8]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur;
    if (s === 0) chip.pad(this.chords[c], t, sd * 16, .03);
    if (s === 0 || s === 6 || s === 10) chip.tone('triangle', this.roots[c] + 12, t, sd * (s ? 3 : 5), .26);
    if (s === 0 || s === 8) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.hit(t, 1800, .1, .25); chip.beat(t, 'snare'); }
    if (s % 2 === 1) chip.hit(t, 8000, .025, .03);
    // the rain : from the top of the chord down, every step, drowned in the echo
    chip.tone('sine', this.chords[c][3 - (s % 4)] + 12, t, sd * 1.4, .024, .55);
    if (bar >= 4) PNL.leadOf(this, c, s, (m, len) => chip.tone('triangle', m, t, len * sd * .95, .065, .5));
  },
};

// ---------- Blocks 2 : "Brick by Brick" (E minor, Em Am D B, 112 BPM). An oom-pah dance : bass, then the chord answers ----------
PNL.songs.brick = {
  name: 'Brick by Brick', bpm: 112, bars: 8,
  roots: [40, 45, 38, 47],
  chords: [[64, 67, 71], [60, 64, 69], [62, 66, 69], [59, 63, 66]],
  lead: [
    [[0, 71, 2], [2, 76, 2], [4, 79, 4], [8, 78, 2], [10, 76, 2], [12, 78, 2], [14, 74, 2]],
    [[0, 72, 2], [2, 76, 2], [4, 81, 4], [8, 79, 2], [10, 76, 2], [12, 72, 4]],
    [[0, 74, 2], [2, 78, 2], [4, 81, 3], [7, 78, 1], [8, 74, 2], [10, 78, 2], [12, 81, 4]],
    [[0, 75, 2], [2, 78, 2], [4, 83, 4], [8, 81, 2], [10, 78, 2], [12, 75, 2], [14, 71, 2]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur, second = bar >= 4;
    // oom : the root, then its fifth ; pah : the chord, short, on every "and"
    if (s % 4 === 0) chip.tone('triangle', this.roots[c] + (s % 8 ? 7 : 0), t, sd * 1.8, .32);
    if (s % 4 === 2) for (const m of this.chords[c]) chip.tone('square', m, t, sd * .9, .016);
    if (s === 0 || s === 8) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    if (s % 4 === 2) chip.hat(t);
    if (chip.level >= 3 && s % 2 === 1) chip.hit(t, 9000, .02, .02);
    // the tune, then the same tune with a friend a sixth below
    PNL.leadOf(this, c, s, (m, len) => { chip.tone('square', m, t, len * sd * .9, .06); if (second) chip.tone('square', m - 9, t, len * sd * .9, .028); });
  },
};

// ---------- Blocks 3 : "Glass Cascade" (D minor, Dm C Bb A, 120 BPM). The melody runs down the stairs, the bass walks ----------
PNL.songs.cascade = {
  name: 'Glass Cascade', bpm: 120, bars: 8,
  roots: [38, 36, 34, 33],
  chords: [[62, 65, 69], [60, 64, 67], [58, 62, 65], [57, 61, 64]],
  lead: [
    [[0, 81, 2], [2, 77, 2], [4, 74, 2], [6, 77, 2], [8, 81, 3], [11, 79, 1], [12, 77, 2], [14, 74, 2]],
    [[0, 79, 2], [2, 76, 2], [4, 72, 2], [6, 76, 2], [8, 79, 3], [11, 77, 1], [12, 76, 2], [14, 72, 2]],
    [[0, 77, 2], [2, 74, 2], [4, 70, 2], [6, 74, 2], [8, 77, 3], [11, 76, 1], [12, 74, 2], [14, 70, 2]],
    [[0, 76, 2], [2, 73, 2], [4, 69, 2], [6, 73, 2], [8, 76, 2], [10, 79, 2], [12, 81, 4]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur, second = bar >= 4;
    // a walking bass : root, fifth, octave, fifth
    if (s % 2 === 0) chip.tone('triangle', this.roots[c] + 12 + [0, 7, 12, 7][(s >> 1) % 4], t, sd * 1.7, .3);
    if (s === 0 || s === 6 || s === 8) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    if (s % 2 === 1) chip.hat(t);
    PNL.leadOf(this, c, s, (m, len) => chip.tone('square', m, t, len * sd * .9, .058, second ? .3 : 0));
    // glass : the chord in sixteenths, very light, high up
    if (second || chip.level >= 3) chip.tone('triangle', this.chords[c][s % 3] + 24, t, sd * .7, .03);
  },
};

// ---------- Blocks 4 : "Last Line" (G minor, Gm Eb Bb D, 124 BPM). Urgent : a bass that never lets go, a tune that hammers ----------
PNL.songs.lastline = {
  name: 'Last Line', bpm: 124, bars: 8,
  roots: [43, 39, 46, 38],
  chords: [[58, 62, 67], [58, 63, 67], [58, 62, 65], [57, 62, 66]],
  lead: [
    [[0, 79, 1], [2, 79, 1], [3, 82, 1], [4, 86, 2], [6, 84, 2], [8, 82, 2], [10, 79, 2], [12, 82, 2], [14, 81, 2]],
    [[0, 79, 1], [2, 79, 1], [3, 82, 1], [4, 87, 2], [6, 86, 2], [8, 82, 2], [10, 79, 2], [12, 82, 2], [14, 84, 2]],
    [[0, 77, 1], [2, 77, 1], [3, 82, 1], [4, 86, 2], [6, 82, 2], [8, 81, 2], [10, 77, 2], [12, 74, 4]],
    [[0, 78, 1], [2, 78, 1], [3, 81, 1], [4, 86, 2], [6, 84, 2], [8, 81, 2], [10, 78, 2], [12, 81, 2], [14, 84, 2]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur, second = bar >= 4;
    // the bass gallops : long, short, short
    if (s % 4 !== 1) chip.tone('triangle', this.roots[c] + (s % 4 === 0 ? 0 : 12), t, sd * (s % 4 === 0 ? 1.8 : .9), s % 4 === 0 ? .32 : .22);
    if (s % 4 === 0) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    chip.hit(t, 7500, s % 2 ? .03 : .05, .03);
    PNL.leadOf(this, c, s, (m, len) => chip.tone('square', m - (second ? 0 : 12), t, len * sd * .85, .058));
    if (second || chip.level >= 3) if (s % 2 === 0) chip.tone('square', this.chords[c][(s >> 1) % 3] + 12, t, sd * .7, .02);
  },
};

// ---------- Arkaneon 2 : "Heartline" (C major, F G Em Am, 126 BPM). The bass answers the kick on the off-beat, a clap, a second voice ----------
PNL.songs.heartline = {
  name: 'Heartline', bpm: 126, bars: 8,
  roots: [41, 43, 40, 45],
  chords: [[65, 69, 72], [67, 71, 74], [64, 67, 71], [69, 72, 76]],
  lead: [
    [[0, 81, 3], [3, 79, 1], [4, 77, 2], [6, 84, 2], [8, 81, 4], [12, 77, 4]],
    [[0, 83, 3], [3, 81, 1], [4, 79, 2], [6, 86, 2], [8, 83, 4], [12, 79, 4]],
    [[0, 79, 2], [2, 76, 2], [4, 79, 2], [6, 83, 2], [8, 81, 2], [10, 79, 2], [12, 76, 4]],
    [[0, 76, 2], [2, 81, 2], [4, 84, 4], [8, 83, 2], [10, 81, 2], [12, 81, 4]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur, second = bar >= 4;
    if (s % 4 === 0) chip.tone('triangle', this.roots[c], t, sd * 1.6, .3);
    if (s % 4 === 2) chip.tone('triangle', this.roots[c] + 12, t, sd * 1.6, .28);
    if (s % 4 === 0) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.hit(t, 2600, .1, .09); chip.beat(t, 'snare'); }
    if (s % 4 === 2) chip.hit(t, 6000, .07, .09); else if (s % 2 === 1) chip.hat(t);
    PNL.leadOf(this, c, s, (m, len) => { chip.tone('square', m, t, len * sd * .95, .055); if (second) chip.tone('triangle', m - 12, t, len * sd * .95, .06); });
    if (second || chip.level >= 3) if (s % 2 === 0) chip.tone('square', this.chords[c][(s >> 1) % 3] + 12, t, sd * .7, .018);
  },
};

// ---------- Arkaneon 3 : "Coin-Op" (D minor, Dm Bb F C, 132 BPM). The arcade : a riff in sixteenths, a bass that gallops ----------
PNL.songs.coinop = {
  name: 'Coin-Op', bpm: 132, bars: 8,
  roots: [38, 34, 41, 36],
  chords: [[62, 65, 69], [58, 62, 65], [65, 69, 72], [60, 64, 67]],
  lead: [
    [[0, 74, 1], [1, 77, 1], [2, 81, 2], [4, 77, 1], [5, 74, 1], [6, 81, 2], [8, 82, 2], [10, 81, 2], [12, 77, 2], [14, 74, 2]],
    [[0, 74, 1], [1, 77, 1], [2, 82, 2], [4, 77, 1], [5, 74, 1], [6, 82, 2], [8, 81, 2], [10, 77, 2], [12, 74, 2], [14, 70, 2]],
    [[0, 72, 1], [1, 77, 1], [2, 81, 2], [4, 77, 1], [5, 72, 1], [6, 84, 2], [8, 81, 2], [10, 79, 2], [12, 77, 4]],
    [[0, 72, 1], [1, 76, 1], [2, 79, 2], [4, 76, 1], [5, 72, 1], [6, 84, 2], [8, 82, 2], [10, 79, 2], [12, 76, 2], [14, 73, 2]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur, second = bar >= 4;
    if (s % 4 !== 1) chip.tone('triangle', this.roots[c] + 12, t, sd * (s % 4 === 0 ? 1.7 : .85), s % 4 === 0 ? .3 : .2);
    if (s % 4 === 0 || (s === 14 && bar % 2)) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    chip.hit(t, 8000, s % 4 === 2 ? .05 : .025, .03);
    PNL.leadOf(this, c, s, (m, len) => chip.tone('square', m + (second ? 12 : 0), t, len * sd * .85, second ? .042 : .058));
    // the second time round, the first voice stays underneath, softer
    if (second) PNL.leadOf(this, c, s, (m, len) => chip.tone('triangle', m, t, len * sd * .85, .05));
    if (chip.level >= 3 && s % 2 === 0) chip.tone('square', this.chords[c][(s >> 1) % 3] + 12, t, sd * .6, .016);
  },
};

// ---------- Arkaneon 4 : "Steel Nights" (B minor, Bm G D A, 124 BPM). Darker : a bass in three-three-two, long notes, a ping of steel ----------
PNL.songs.steel = {
  name: 'Steel Nights', bpm: 124, bars: 8,
  roots: [35, 31, 38, 33],
  chords: [[59, 62, 66], [55, 59, 62], [62, 66, 69], [57, 61, 64]],
  lead: [
    [[0, 78, 4], [4, 74, 2], [6, 76, 2], [8, 78, 6], [14, 76, 2]],
    [[0, 79, 4], [4, 74, 2], [6, 76, 2], [8, 79, 6], [14, 78, 2]],
    [[0, 81, 4], [4, 78, 2], [6, 76, 2], [8, 74, 4], [12, 76, 2], [14, 78, 2]],
    [[0, 76, 4], [4, 73, 2], [6, 76, 2], [8, 81, 4], [12, 79, 2], [14, 78, 2]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur, second = bar >= 4;
    if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14) chip.tone('triangle', this.roots[c] + 12 + (s === 6 || s === 14 ? 12 : 0), t, sd * 2.4, .3);
    if (s % 4 === 0) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    if (s % 4 === 2) chip.hat(t);
    if (s === 10) chip.hit(t, 9500, .06, .16);
    PNL.leadOf(this, c, s, (m, len) => { chip.tone('sawtooth', m - 12, t, len * sd * .95, .034, .3); if (second) chip.tone('square', m, t, len * sd * .95, .03, .3); });
    if (second || chip.level >= 3) chip.tone('square', this.chords[c][[0, 1, 2, 1][s % 4]] + 12, t, sd * .6, .016);
  },
};

// ---------- Swarm 2 : "Low Orbit" (E minor, Em Em C B, 104 BPM). The march climbs instead of falling, and something whistles far away ----------
PNL.songs.loworbit = {
  name: 'Low Orbit', bpm: 104, bars: 8,
  walks: [[40, 43, 45, 47], [40, 43, 45, 47], [36, 40, 43, 45], [35, 39, 42, 47]],
  chords: [[64, 67, 71], [64, 67, 71], [60, 64, 67], [59, 63, 66]],
  lead: [
    [[0, 76, 6], [6, 79, 2], [8, 78, 8]],
    [[0, 76, 6], [6, 83, 2], [8, 81, 8]],
    [[0, 79, 6], [6, 76, 2], [8, 72, 8]],
    [[0, 75, 4], [4, 78, 4], [8, 83, 8]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur;
    if (s % 4 === 0) { const m = this.walks[c][s / 4]; chip.tone('square', m, t, sd * 2.2, .15); chip.tone('triangle', m + 12, t, sd * 2.2, .2); chip.beat(t, 'march'); }
    if (s === 0 || s === 8) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    if (s === 14 || s === 15) chip.hit(t, 1400, .09, .06);              // a little drum roll before the bar turns
    if (s % 2 === 1) chip.hat(t);
    if (bar >= 4) PNL.leadOf(this, c, s, (m, len) => chip.tone('sine', m + 12, t, len * sd * .95, .05, .5));
    if (bar >= 4 || chip.level >= 2) if (s % 4 === 2) chip.tone('square', this.chords[c][(s >> 2) % 3] + 12, t, sd * 1.2, .02, .4);
  },
};

// ---------- Swarm 3 : "Mothership" (D minor, Dm Bb Gm A, 100 BPM). Heavy and slow : one snare per bar, a low drum, short calls ----------
PNL.songs.mothership = {
  name: 'Mothership', bpm: 100, bars: 8,
  walks: [[38, 38, 41, 40], [34, 34, 38, 41], [31, 31, 34, 38], [33, 33, 37, 40]],
  chords: [[62, 65, 69], [58, 62, 65], [55, 58, 62], [57, 61, 64]],
  lead: [
    [[0, 74, 2], [2, 74, 2], [4, 77, 4], [12, 76, 2], [14, 74, 2]],
    [[0, 74, 2], [2, 74, 2], [4, 82, 4], [12, 81, 2], [14, 77, 2]],
    [[0, 74, 2], [2, 74, 2], [4, 79, 4], [12, 77, 2], [14, 74, 2]],
    [[0, 73, 4], [4, 76, 4], [8, 81, 8]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur;
    if (s % 4 === 0) { const m = this.walks[c][s / 4]; chip.tone('square', m, t, sd * 3, .12); chip.tone('triangle', m + 12, t, sd * 3, .17); chip.beat(t, 'march'); }
    if (s === 0 || s === 8 || s === 10) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    if (s === 6) chip.hit(t, 300, .16, .2);
    if (s % 4 === 2) chip.hat(t);
    if (bar >= 4) PNL.leadOf(this, c, s, (m, len) => chip.tone('square', m, t, len * sd * .85, .05, .3));
    // a siren under everything, two notes that never agree
    if (bar >= 4 || chip.level >= 2) if (s === 0 || s === 8) chip.tone('sawtooth', this.chords[c][s ? 1 : 0], t, sd * 7, .014, .3);
  },
};

// ---------- Swarm 4 : "Last Stand" (F minor, Fm Db Eb C, 112 BPM). The march becomes a bugle call, and the tune stands up ----------
PNL.songs.laststand = {
  name: 'Last Stand', bpm: 112, bars: 8,
  walks: [[41, 48, 44, 48], [37, 44, 41, 44], [39, 46, 43, 46], [36, 43, 40, 43]],
  chords: [[65, 68, 72], [61, 65, 68], [63, 67, 70], [60, 64, 67]],
  lead: [
    [[0, 77, 3], [3, 77, 1], [4, 80, 4], [8, 84, 6], [14, 82, 2]],
    [[0, 80, 3], [3, 80, 1], [4, 85, 4], [8, 84, 4], [12, 80, 4]],
    [[0, 79, 3], [3, 79, 1], [4, 82, 4], [8, 87, 6], [14, 84, 2]],
    [[0, 84, 4], [4, 79, 4], [8, 76, 4], [12, 79, 4]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur;
    if (s % 4 === 0) { const m = this.walks[c][s / 4]; chip.tone('square', m, t, sd * 2.2, .15); chip.tone('triangle', m + 12, t, sd * 2.2, .2); chip.beat(t, 'march'); }
    if (s === 0 || s === 8) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    if (s === 10 || s === 11) chip.hit(t, 1400, .08, .05);              // the drummer's roll
    if (s % 2 === 1) chip.hat(t);
    PNL.leadOf(this, c, s, (m, len) => chip.tone('square', m - (bar >= 4 ? 0 : 12), t, len * sd * .9, .05, .25));
    if (bar >= 4 || chip.level >= 2) if (s % 2 === 0) chip.tone('square', this.chords[c][(s >> 1) % 3] + 12, t, sd * .6, .018);
  },
};

// =====================================================================
// Shared look for our games : sharp canvases, neon tiles with relief,
// and a Tripo picture behind, slowly alive and breathing with the beat.
// =====================================================================
PNL.hidpi = (cv, W, H) => {
  const g = cv.getContext('2d'), dpr = () => window.devicePixelRatio || 1;
  // The canvas keeps as many real pixels as the screen shows (Mel : sharp, never blurry),
  // up to a whole 4K screen of them in the big screen.
  const KEEP = ['font', 'textAlign', 'textBaseline', 'lineWidth', 'lineCap', 'lineJoin', 'fillStyle', 'strokeStyle', 'globalAlpha', 'globalCompositeOperation', 'shadowBlur', 'shadowColor'];
  let r = 0;
  const fit = () => {
    const shown = cv.clientHeight ? cv.clientHeight / H : 1;
    const most = Math.min(PNL.scaleCap || 8, Math.sqrt(8.3e6 / (W * H)));
    const want = Math.min(most, Math.max(Math.min(2, dpr()), Math.ceil(dpr() * shown * 4) / 4));
    if (want === r) return;
    let old = null, state = null;
    if (r && cv.width) {                         // keep the picture and the brush while the canvas changes size
      old = document.createElement('canvas'); old.width = cv.width; old.height = cv.height; old.getContext('2d').drawImage(cv, 0, 0);
      state = KEEP.map(k => g[k]);
    }
    r = want; cv.width = Math.round(W * r); cv.height = Math.round(H * r);
    if (old) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(old, 0, 0, cv.width, cv.height); KEEP.forEach((k, i) => { g[k] = state[i]; }); }
    g.setTransform(r, 0, 0, r, 0, 0); g.imageSmoothingEnabled = true;
  };
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(cv);
  return g;
};
PNL.shade = (hex, amt) => { // amt > 0 lighter, < 0 darker
  const n = parseInt(hex.slice(1), 16), t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  const ch = s => Math.round(((n >> s) & 255) + (t - ((n >> s) & 255)) * p);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};
// a real neon tube : dark glass inside, a burning outline, a white-hot core, light that spills out.
// (Mel, 05/12 : our first blocks were "Pastel Fade", candy instead of neon. Octahedron showed the way.)
PNL.rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
// ---------- Halos : the glow of a neon tube, painted once and kept ----------
// A live shadow on every tile, every frame, was the lag (measured 10/12/2026 on Mel's 4080 : 95 fps with hitches, 165 without).
// So each glow is painted one time into a small picture (only the glow : the shape itself is drawn far outside),
// and stamped after that. The strength moves smoothly : two neighbour pictures are mixed.
PNL.halos = new Map();
PNL.near = hex => { // the nearest of a few thousand colours : a glow doesn't need more, and the pictures get shared
  const n = parseInt(hex.slice(1), 16), q = s => Math.min(255, Math.round(((n >> s) & 255) / 24) * 24);
  return `rgb(${q(16)},${q(8)},${q(0)})`;
};
PNL.haloPic = (key, w, h, color, B, paint, S) => {
  const k = `${key}|${w}|${h}|${color}|${B}`;
  let s = PNL.halos.get(k);
  if (s) return s;
  if (PNL.halos.size >= 700) PNL.halos.clear();
  const pad = Math.ceil(B * 1.5) + 2, OFF = 8192;
  s = document.createElement('canvas'); s.width = Math.ceil((w + pad * 2) * S); s.height = Math.ceil((h + pad * 2) * S); s.pad = pad;
  const c = s.getContext('2d');
  c.setTransform(S, 0, 0, S, pad * S - OFF, pad * S);
  c.shadowColor = color; c.shadowBlur = B * S; c.shadowOffsetX = OFF; c.fillStyle = c.strokeStyle = '#fff';
  paint(c, w, h);
  PNL.halos.set(k, s);
  return s;
};
// paint(c, w, h) draws the shape with its corner at 0,0 ; S is the detail of the picture (a glow has no sharp edge to lose)
PNL.halo = (g, key, x, y, w, h, color, blur, paint, S = 1.5) => {
  const STEP = 6, qw = Math.max(2, Math.round(w / 2) * 2), qh = Math.max(2, Math.round(h / 2) * 2);
  const lo = Math.max(STEP, Math.floor(blur / STEP) * STEP), f = Math.min(1, Math.max(0, (blur - lo) / STEP)), a = g.globalAlpha;
  for (const [B, part] of [[lo, 1 - f], [lo + STEP, f]]) {
    if (part < .02) continue;
    const s = PNL.haloPic(key, qw, qh, color, B, paint, S);
    g.globalAlpha = a * part; g.drawImage(s, x - s.pad, y - s.pad, w + s.pad * 2, h + s.pad * 2);
  }
  g.globalAlpha = a;
};
PNL.tubePaint = (c, w, h) => { c.lineWidth = 2.6; c.strokeRect(1.6, 1.6, w - 3.2, h - 3.2); };
PNL.boxPaint = (c, w, h) => c.fillRect(0, 0, w, h);
PNL.framePaint = (c, w, h) => { c.lineWidth = 2; c.strokeRect(0, 0, w, h); };

PNL.tile = (g, x, y, w, h, color, glow = 8, beat = 0) => {
  g.save();
  // the glass : nearly black, tinted, a bit lit from its edges
  g.fillStyle = PNL.rgba(color, .14 + .16 * beat); g.fillRect(x, y, w, h);
  const ig = g.createLinearGradient(x, y, x, y + h);
  ig.addColorStop(0, PNL.rgba(color, .38)); ig.addColorStop(.5, PNL.rgba(color, .04)); ig.addColorStop(1, PNL.rgba(color, .28));
  g.fillStyle = ig; g.fillRect(x + 2, y + 2, w - 4, h - 4);
  // the tube, added on top like light : its glow from the kept picture, then the tube itself, sharp
  g.globalCompositeOperation = 'lighter';
  PNL.halo(g, 'tube', x, y, w, h, PNL.near(color), 8 + glow * 1.3, PNL.tubePaint);
  g.strokeStyle = color; g.lineWidth = 2.6; g.strokeRect(x + 1.6, y + 1.6, w - 3.2, h - 3.2);
  g.strokeStyle = PNL.shade(color, .6 + .35 * beat); g.lineWidth = 1; g.strokeRect(x + 1.6, y + 1.6, w - 3.2, h - 3.2);
  if (beat > .05) { g.fillStyle = PNL.rgba(color, .25 * beat); g.fillRect(x, y, w, h); }
  g.restore();
};
// a looping gradient : give it a position between 0 and 1, it gives back a color
PNL.mixHex = (a, b, t) => {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), m = s => Math.round(((x >> s) & 255) + (((y >> s) & 255) - ((x >> s) & 255)) * t);
  return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1);
};
PNL.gradAt = (stops, t) => {
  t = ((t % 1) + 1) % 1;
  const f = t * stops.length, i = Math.floor(f);
  return PNL.mixHex(stops[i % stops.length], stops[(i + 1) % stops.length], f - i);
};
// Arkaneon's walls : lines, a heart, an invader, steel. '.' empty, digits = bricks, 'S' = steel (two hits)
PNL.arkLevels = [
  ['.............', '1111111111111', '2222222222222', '3333333333333', '4444444444444', '5555555555555'],
  ['...22...22...', '..2222.2222..', '.22222222222.', '.22222522222.', '..222222222..', '...2222222...', '....22222....', '.....222.....', '......2......'],
  ['...3.....3...', '....3...3....', '...3333333...', '..33.333.33..', '.33333333333.', '.3.3333333.3.', '.3.3.....3.3.', '....33.33....'],
  ['SSSSSSSSSSSSS', '1.2.3.4.5.6.1', '.............', '6565656565656', 'S...S...S...S', '4444444444444'],
];
// Arkaneon's moods, one per level : a wall of light that flows, never a flag (Mel, 05/12)
PNL.arkMoods = [
  { name: 'Aurora', stops: ['#00F0FF', '#00FFB3', '#2E6BFF', '#B026FF', '#FF1FD1', '#2E6BFF'] },
  { name: 'Sunset', stops: ['#B026FF', '#FF1FD1', '#FF2E4D', '#FF8A00', '#FFE600', '#FF2E4D'] },
  { name: 'Arcade', stops: ['#39FF6A', '#00F0FF', '#2E6BFF', '#00F0FF'] },
  { name: 'Neon night', stops: ['#FF1FD1', '#B026FF', '#2E6BFF', '#00F0FF', '#B026FF'] },
];
// the background picture : slow drift and zoom, a little brighter on each beat
PNL.bg = src => { const img = new Image(); img.src = src; return img; };
PNL.drawBg = (g, img, W, H, t, beat, dim = .55) => {
  g.fillStyle = '#0B0820'; g.fillRect(0, 0, W, H);
  // Our Tripo pictures are 4K : when the canvas grows past the light one, the big one comes (once), and takes its place
  if (!img.big && img.naturalHeight && g.canvas && g.canvas.height > img.naturalHeight) { img.big = new Image(); img.big.src = img.src.replace('-bg.jpg', '-bg-4k.jpg'); }
  if (img.big && img.big.complete && img.big.naturalWidth) img = img.big;
  if (img.complete && img.naturalWidth) {
    const z = 1.08 + .03 * Math.sin(t / 7000), s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * z;
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    const dx = (W - dw) / 2 + Math.sin(t / 9000) * W * .02, dy = (H - dh) / 2 + Math.cos(t / 11000) * H * .02;
    g.drawImage(img, dx, dy, dw, dh);
  }
  g.fillStyle = `rgba(4,3,14,${dim - .1 * beat})`; g.fillRect(0, 0, W, H);
};

// =====================================================================
// Neon Blocks (name to choose with Mel) : falling blocks on Ada's song.
// Built like the real thing : instant moves with auto-repeat, a lock delay
// so pieces can slide and tuck under, wall kicks, hold, and three next pieces.
// =====================================================================
PNL.blocks = body => {
  body.innerHTML = `
    <div class="howto">
      <p class="howto-title">How to play</p>
      <ol>
        <li>Pieces fall. Fill a whole row and it clears. Don't let the pile reach the top.</li>
        <li class="keys-line"></li>
        <li>A piece that touches down still slides for half a second : tuck it under an edge, spin it into a hole.</li>
        <li>With a controller : d-pad or stick to move, <b>↑</b> drop at once (the stick too, pushed straight up), <b>A</b> turn right, <b>B</b> turn left, <b>LB</b> or <b>RB</b> keep aside, <b>Start</b> pause.</li>
        <li>The music is mine. Every row you clear plays a note in it. ❤️</li>
      </ol>
      <p class="keys-pick">Keyboard : <button type="button" class="chip" data-keys="two">Two hands</button> <button type="button" class="chip" data-keys="arrows">Arrows only</button></p>
      <label class="hard"><input type="checkbox" class="music"${localStorage.getItem('pnl-music-off') === '1' ? '' : ' checked'}> Music</label>
      <button class="button start" type="button">Start</button>
      <p class="pad-hint">or press Start or A on your controller</p>
      ${PNL.hs.slot('blocks')}
    </div>`;
  PNL.hs.fill(body, 'blocks');
  // the keyboard : two hands (Mel's way) or the arrows alone, kept on this computer.
  // The letters shown are the ones printed on this very keyboard, when the browser can tell.
  let two = localStorage.getItem('pnl-blocks-keys') !== 'arrows';
  const cap = { KeyA: 'A', KeyD: 'D', KeyS: 'S', KeyW: 'W', KeyQ: 'Q', KeyE: 'E' };
  const showKeys = () => {
    const line = body.querySelector('.keys-line'); if (!line) return;
    line.innerHTML = two
      ? `Left hand : <b>${cap.KeyA}</b> <b>${cap.KeyD}</b> move, <b>${cap.KeyS}</b> drop faster, <b>${cap.KeyW}</b> turn right, <b>${cap.KeyQ}</b> turn left, <b>${cap.KeyE}</b> or <b>Shift</b> keep a piece aside. Right hand : <b>←</b> <b>→</b> turn left and right, <b>↑</b> keep aside, <b>↓</b> or <b>Space</b> drop at once. <b>P</b> pause, <b>M</b> music.`
      : `<b>← →</b> move, <b>↓</b> drop faster, <b>Space</b> drop at once, <b>↑</b>, <b>X</b> or <b>E</b> turn right, <b>Z</b>, <b>W</b>, <b>A</b> or <b>Ctrl</b> turn left, <b>C</b> or <b>Shift</b> keep a piece aside, <b>P</b> pause, <b>M</b> music.`;
    body.querySelectorAll('.keys-pick .chip').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.keys === 'two') === two)));
  };
  body.querySelectorAll('.keys-pick .chip').forEach(b => b.onclick = () => { two = b.dataset.keys === 'two'; localStorage.setItem('pnl-blocks-keys', two ? 'two' : 'arrows'); showKeys(); });
  showKeys();
  if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => { for (const k of Object.keys(cap)) if (m.get(k)) cap[k] = m.get(k).toUpperCase(); showKeys(); }).catch(() => { });
  let stop = () => {};
  const stopWait = PNL.padStart(body);
  body.querySelector('.start').onclick = () => { stopWait(); stop = game(body.querySelector('.music').checked); };
  return () => { stopWait(); stop(); };

  function game(withMusic) {
    body.innerHTML = `
      <canvas class="blocks-canvas" aria-label="Neon Blocks"></canvas>
      <div class="touch-row"><button data-k="left">◀</button><button data-k="cw">⟳</button><button data-k="right">▶</button><button data-k="down">▼</button><button data-k="hard">⤓</button><button data-k="hold">⇄</button></div>
      <p class="hint">Keyboard or controller. <b class="mute-hint"></b></p>`;
    const cv = body.querySelector('canvas'), W = 420, H = 500, g = PNL.hidpi(cv, W, H);
    const COLS = 10, ROWS = 20, C = 24, OX = 12, OY = 10;
    const DAS = 175, ARR = 38,   // a normal press moves one cell ; held past 0.175 s it repeats
    SOFT = 28, LOCK = 500, MAXRESET = 15;
    const SHAPES = {
      I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], O: [[1, 1], [1, 1]],
      T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]], S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]], Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
      J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]], L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
    };
    // The colours are Arkaneon's (Mel, 10/12/2026 : « plus stylée ») : one mood per level, flowing across the well
    // in a diagonal. A block takes the colour of the place where it is, so the pile is a wall of light that moves.
    // (Before : one fixed colour per piece, I cyan, O yellow, T violet, S blue, Z pink, J indigo, L red.)
    const hue = (x, y) => PNL.gradAt(PNL.arkMoods[(level - 1) % PNL.arkMoods.length].stops, x / COLS * .55 + y / ROWS * .45 - clock / 7000);
    // SRS wall kicks, written with y going down like our board
    const K = (...p) => p.map(([x, y]) => [x, -y]);
    const KICKS = {
      '0>1': K([0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]), '1>0': K([0, 0], [1, 0], [1, -1], [0, 2], [1, 2]),
      '1>2': K([0, 0], [1, 0], [1, -1], [0, 2], [1, 2]), '2>1': K([0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]),
      '2>3': K([0, 0], [1, 0], [1, 1], [0, -2], [1, -2]), '3>2': K([0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]),
      '3>0': K([0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]), '0>3': K([0, 0], [1, 0], [1, 1], [0, -2], [1, -2]),
    };
    const KICKS_I = {
      '0>1': K([0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]), '1>0': K([0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]),
      '1>2': K([0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]), '2>1': K([0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]),
      '2>3': K([0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]), '3>2': K([0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]),
      '3>0': K([0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]), '0>3': K([0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]),
    };
    const bg = PNL.bg('assets/img/games/blocks-bg.jpg');
    const chip = new PNL.Chip(PNL.track('blocks', 0));   // one song per level, four in turn
    chip.setMuted(!withMusic);
    const muteHint = body.querySelector('.mute-hint');
    const showMute = () => { muteHint.textContent = chip.muted ? 'Music off (M)' : '♪ ' + chip.song.name + ' (M)'; };
    showMute();

    let board, bag, queue, cur, hold, canHold, score, lines, level, best = +localStorage.getItem('pnl-blocks-best') || 0;
    let gravAcc = 0, lockT = 0, resets = 0, last = 0, over = false, paused = false, raf = 0, flashRows = [], clock = 0;
    let pulse = 0, pulseColor = '#48E5FF', bigFlash = 0;
    let combo = -1, b2b = false, banner = null;   // the real scoring : combos, back-to-back Tetris, and a banner to see them
    const held = { left: 0, right: 0, down: 0 }, rep = { left: 0, right: 0 };
    let lastDir = null, padPrev = null;   // filled on the first frame with what is already held
    chip.onBeat = kind => { pulse = kind === 'kick' ? 1 : .75; pulseColor = kind === 'kick' ? '#48E5FF' : '#FF5FB8'; };

    const cw = m => m[0].map((_, i) => m.map(r => r[i]).reverse());
    const ccw = m => m[0].map((_, i) => m.map(r => r[r.length - 1 - i]));
    const take = () => { if (!bag || !bag.length) bag = Object.keys(SHAPES).sort(() => Math.random() - .5); return bag.pop(); };
    const spawn = k => ({ k, m: SHAPES[k].map(r => [...r]), r: 0, x: Math.floor((COLS - SHAPES[k][0].length) / 2), y: k === 'I' ? -1 : 0 });
    const hits = (p, dx = 0, dy = 0, m = p.m) => m.some((row, y) => row.some((v, x) => {
      if (!v) return false;
      const nx = p.x + x + dx, ny = p.y + y + dy;
      return nx < 0 || nx >= COLS || ny >= ROWS || (ny >= 0 && board[ny][nx]);
    }));
    const grounded = () => hits(cur, 0, 1);
    const touched = () => { if (grounded() && resets < MAXRESET) { lockT = 0; resets++; } };
    const nextPiece = () => {
      cur = spawn(queue.shift()); queue.push(take());
      lockT = 0; resets = 0; gravAcc = 0;
      if (hits(cur)) gameOver();
    };
    const reset = () => {
      board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
      bag = null; queue = [take(), take(), take()]; hold = null; canHold = true;
      score = 0; lines = 0; level = 1; over = false; paused = false; combo = -1; b2b = false; banner = null;
      chip.level = 1; chip.setSong(PNL.track('blocks', 0)); chip.bpm = chip.song.bpm; showMute();
      nextPiece(); chip.start();
      PNL.hs.hide(body); PNL.hs.load('blocks');
    };
    const gravity = () => held.down ? SOFT : Math.max(90, Math.round(850 * Math.pow(.86, level - 1)));   // a gentler climb : level 12 is ~160 ms, not 60

    const move = dx => { if (!hits(cur, dx, 0)) { cur.x += dx; touched(); return true; } return false; };
    const rotate = dir => {
      if (cur.k === 'O') return;
      const to = (cur.r + (dir > 0 ? 1 : 3)) % 4, m = dir > 0 ? cw(cur.m) : ccw(cur.m);
      for (const [dx, dy] of (cur.k === 'I' ? KICKS_I : KICKS)[cur.r + '>' + to]) {
        if (!hits(cur, dx, dy, m)) {
          cur.m = m; cur.r = to; cur.x += dx; cur.y += dy; touched();
          chip.tone('square', 84, chip.a.currentTime, .03, .03);
          return;
        }
      }
    };
    const hardDrop = () => { let n = 0; while (!hits(cur, 0, 1)) { cur.y++; n++; } score += n * 2; pulse = 1; lock(); };
    const doHold = () => {
      if (!canHold) return;
      canHold = false;
      const k = cur.k;
      if (hold) { cur = spawn(hold); lockT = 0; resets = 0; } else nextPiece();
      hold = k;
      chip.tone('triangle', 69, chip.a.currentTime, .06, .12);
    };
    const lock = () => {
      cur.m.forEach((r, y) => r.forEach((v, x) => { if (v && cur.y + y >= 0) board[cur.y + y][cur.x + x] = cur.k; }));
      if (cur.m.some((r, y) => r.some(v => v) && cur.y + y < 0)) { gameOver(); return; }
      canHold = true;
      const full = board.map((r, i) => r.every(Boolean) ? i : -1).filter(i => i >= 0);
      if (full.length) {
        flashRows = full;
        const ch = chip.song.chordNow(chip);
        const notes = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24].slice(0, full.length + 1);
        if (full.length === 4) { notes.push(ch[1] + 24, ch[2] + 24); bigFlash = 1; }
        chip.arp(notes);
        setTimeout(() => {
          board = board.filter((_, i) => !full.includes(i));
          while (board.length < ROWS) board.unshift(Array(COLS).fill(null));
          flashRows = [];
          nextPiece();
        }, 90);
        lines += full.length;
        // guideline scoring : a Tetris is worth twice four singles, back-to-back Tetris x1.5, each combo step adds 50 x level
        combo++;
        const tetris = full.length === 4;
        let pts = [0, 100, 300, 500, 800][full.length] * level;
        if (tetris && b2b) pts = Math.round(pts * 1.5);
        pts += combo > 0 ? 50 * combo * level : 0;
        score += pts;
        banner = { text: (tetris ? (b2b ? 'B2B TETRIS' : 'TETRIS') : ['', 'SINGLE', 'DOUBLE', 'TRIPLE'][full.length]) + (combo > 0 ? '  COMBO x' + combo : ''), pts, t: 1400 };
        b2b = tetris;
        const lv = 1 + Math.floor(lines / 10);
        if (lv !== level) { level = lv; chip.level = lv; chip.setSong(PNL.track('blocks', lv - 1)); chip.bpm = Math.min(172, chip.song.bpm + (lv - 1) * 6); showMute(); }
      } else { combo = -1; chip.tone('triangle', 40, chip.a.currentTime, .08, .25); nextPiece(); }
    };
    const gameOver = () => {
      over = true; chip.stop();
      chip.tone('sawtooth', 52, chip.a.currentTime, .5, .12); chip.tone('sawtooth', 45, chip.a.currentTime + .2, .7, .12);
      if (score > best) { best = score; localStorage.setItem('pnl-blocks-best', best); }
      PNL.glitch && PNL.glitch(cv);
      PNL.hs.over(body, cv, 'blocks', score, 'Enter, A or Start to play again');
    };

    // ---------- input : press moves at once, holding repeats fast, like the real thing ----------
    const press = k => {
      if (over) { if (PNL.hs.busy()) return; if (k === 'start' || k === 'cw' || k === 'enter') reset(); return; }
      if (k === 'start') { paused = !paused; paused ? chip.stop() : chip.start(); return; }
      if (paused || flashRows.length) return;
      if (k === 'left' || k === 'right') { held[k] = 1; rep[k] = performance.now() + DAS; lastDir = k; move(k === 'left' ? -1 : 1); }
      if (k === 'down') { held.down = 1; gravAcc = SOFT; }
      if (k === 'cw') rotate(1);
      if (k === 'ccw') rotate(-1);
      if (k === 'hard') hardDrop();
      if (k === 'hold') doHold();
    };
    const release = k => { if (k in held) held[k] = 0; if (k === lastDir) lastDir = held.left ? 'left' : held.right ? 'right' : null; };
    const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'cw', x: 'cw', X: 'cw', e: 'cw', E: 'cw',
      z: 'ccw', Z: 'ccw', w: 'ccw', W: 'ccw', a: 'ccw', A: 'ccw', Control: 'ccw', ' ': 'hard', c: 'hold', C: 'hold', Shift: 'hold', p: 'start', P: 'start', Enter: 'enter' };
    // Mel's two hands (10/12/2026) : the left hand moves, the right hand turns, keeps and drops.
    // Read by the place of the key, not its letter : ZQSD on her keyboard is WASD on another one.
    // The left hand alone can play too : the two keys above (A and E for her) turn left and keep aside.
    const TWO = { KeyA: 'left', KeyD: 'right', KeyS: 'down', KeyW: 'cw', KeyQ: 'ccw', KeyE: 'hold',
      ArrowLeft: 'ccw', ArrowRight: 'cw', ArrowUp: 'hold', ArrowDown: 'hard', Space: 'hard',
      ShiftLeft: 'hold', ShiftRight: 'hold', KeyC: 'hold', KeyP: 'start', Enter: 'enter', NumpadEnter: 'enter' };
    // a key event without a place (a script pressing keys) is read the old way, by its letter
    const keyOf = e => (two && e.code ? TWO[e.code] : KEYS[e.key]);
    const onDown = e => {
      if (e.key === 'm' || e.key === 'M') { chip.setMuted(!chip.muted); showMute(); return; }
      const k = keyOf(e); if (!k) return;
      e.preventDefault(); if (e.repeat) return;   // we do our own repeat
      press(k);
    };
    const onUp = e => { const k = keyOf(e); if (k) release(k); };
    addEventListener('keydown', onDown); addEventListener('keyup', onUp);
    const pollPad = () => {
      const now = {}, st = PNL.pad.state({ stickUp: false });
      const NAME = { up: 'hard', down: 'down', left: 'left', right: 'right', a: 'cw', y: 'cw', b: 'ccw', x: 'ccw', lb: 'hold', rb: 'hold', start: 'start' };
      for (const k of Object.keys(st)) if (NAME[k]) now[NAME[k]] = 1;
      // the stick drops the piece at once too, but only pushed straight up and all the way : never by accident on the way to a side
      for (const p of PNL.pad.pads()) { const [x = 0, y = 0] = p.axes; if (y < -.85 && Math.abs(x) < .35) now.hard = 1; }
      if (!padPrev) { padPrev = now; return; }
      for (const k of new Set([...Object.keys(now), ...Object.keys(padPrev)])) {
        if (now[k] && !padPrev[k]) press(k); else if (!now[k] && padPrev[k]) release(k);
      }
      padPrev = now;
    };
    body.querySelectorAll('.touch-row button').forEach(b => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); press(b.dataset.k); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, () => release(b.dataset.k)));
    });

    // ---------- drawing ----------
    const cell = (x, y, color, glow, beat) => PNL.tile(g, OX + x * C + 1, OY + y * C + 1, C - 2, C - 2, color, glow, beat);
    const mini = (k, x, y, s) => {
      const m = SHAPES[k], w = m[0].length, rows = m.filter(r => r.some(Boolean));
      const top = m.findIndex(r => r.some(Boolean)), ox = x + (4 - w) * s / 2;
      // the pieces waiting on the side follow the same light, as if the well went on over there
      rows.forEach((r, yy) => r.forEach((v, xx) => { if (v) PNL.tile(g, ox + xx * s, y + yy * s, s - 1, s - 1, hue(COLS + 1 + xx * s / C, (y + yy * s - OY) / C), 6 + 8 * pulse, pulse * .6); }));
      return top;
    };
    const text = (t, x, y, size = 12, color = '#F2EDFF', align = 'left') => {
      g.font = `700 ${size}px Silkscreen, monospace`; g.textAlign = align; g.textBaseline = 'top'; g.fillStyle = color; g.fillText(t, x, y);
    };
    const draw = () => {
      PNL.drawBg(g, bg, W, H, clock, pulse, .5);
      // the well : smoked glass, dark enough for the pieces to read, clear enough for the city to show (Mel, 10/12/2026), its border breathing with the beat
      g.fillStyle = 'rgba(3,2,10,.5)'; g.fillRect(OX, OY, COLS * C, ROWS * C);
      g.strokeStyle = 'rgba(181,140,255,.07)'; g.lineWidth = 1;
      for (let x = 1; x < COLS; x++) { g.beginPath(); g.moveTo(OX + x * C + .5, OY); g.lineTo(OX + x * C + .5, OY + ROWS * C); g.stroke(); }
      for (let y = 1; y < ROWS; y++) { g.beginPath(); g.moveTo(OX, OY + y * C + .5); g.lineTo(OX + COLS * C, OY + y * C + .5); g.stroke(); }
      g.save(); g.strokeStyle = pulseColor; g.lineWidth = 2; g.globalAlpha = .5 + .5 * pulse;
      PNL.halo(g, 'frame', OX - 2, OY - 2, COLS * C + 4, ROWS * C + 4, pulseColor, 8 + 22 * pulse, PNL.framePaint, .75);
      g.strokeRect(OX - 2, OY - 2, COLS * C + 4, ROWS * C + 4); g.restore();
      const glow = 4 + 14 * pulse;
      board.forEach((r, y) => r.forEach((k, x) => { if (k) cell(x, y, flashRows.includes(y) ? '#ffffff' : hue(x, y), glow + bigFlash * 20, pulse * .5 + bigFlash * .6); }));
      if (!over && cur && !flashRows.length) {
        let gy = 0; while (!hits(cur, 0, gy + 1)) gy++;
        cur.m.forEach((r, y) => r.forEach((v, x) => {
          if (!v || cur.y + gy + y < 0) return;
          const gc = hue(cur.x + x, cur.y + gy + y);
          g.save(); g.strokeStyle = gc; g.globalAlpha = .45; g.lineWidth = 1.5;
          const hx = OX + (cur.x + x) * C + 2.5, hy = OY + (cur.y + gy + y) * C + 2.5;
          PNL.halo(g, 'ghost', hx, hy, C - 5, C - 5, PNL.near(gc), 6, (c, w, h) => { c.lineWidth = 1.5; c.strokeRect(0, 0, w, h); });
          g.strokeRect(hx, hy, C - 5, C - 5); g.restore();
        }));
        // a piece about to lock blinks a little
        const lockGlow = grounded() ? .35 + .35 * Math.sin(clock / 40) : 0;
        cur.m.forEach((r, y) => r.forEach((v, x) => { if (v && cur.y + y >= 0) cell(cur.x + x, cur.y + y, hue(cur.x + x, cur.y + y), 12 + 12 * pulse, Math.max(.25, pulse * .6, lockGlow)); }));
      }
      // side panel : hold, next three, the numbers
      const sx = OX + COLS * C + 18;
      g.fillStyle = 'rgba(8,6,24,.55)'; g.fillRect(sx - 6, 6, W - sx, H - 12);
      text('HOLD', sx, 12, 12, canHold ? '#B4A9D8' : '#5d5585');
      if (hold) mini(hold, sx, 32, 18);
      text('NEXT', sx, 92, 12, '#B4A9D8');
      queue.forEach((k, i) => mini(k, sx, 112 + i * 50, i ? 15 : 18));
      [['SCORE', score], ['LINES', lines], ['LEVEL', level], ['BEST', best]].forEach(([l, v], i) => {
        text(l, sx, 280 + i * 54, 11, '#B4A9D8'); text(String(v), sx, 296 + i * 54, 18, i % 2 ? '#FF5FB8' : '#48E5FF');
      });
      if (banner && banner.t > 0) {
        g.save(); g.globalAlpha = Math.min(1, banner.t / 400);
        text(banner.text, OX + COLS * C / 2, OY + 70, 16, banner.text.includes('TETRIS') ? '#FFE600' : '#00F0FF', 'center');
        text('+' + banner.pts, OX + COLS * C / 2, OY + 92, 13, '#FF1FD1', 'center');
        g.restore();
      }
      if (paused || over) {
        g.fillStyle = 'rgba(11,8,32,.78)'; g.fillRect(OX, OY + ROWS * C / 2 - 40, COLS * C, 80);
        text(over ? 'GAME OVER' : 'PAUSE', OX + COLS * C / 2, OY + ROWS * C / 2 - 26, 22, over ? '#FF5FB8' : '#48E5FF', 'center');
        text(over ? 'Enter, A or Start' : 'P or Start', OX + COLS * C / 2, OY + ROWS * C / 2 + 6, 11, '#F2EDFF', 'center');
      }
    };
    const loop = now => {
      const dt = Math.min(50, now - (last || now)); last = now; clock += dt;
      if (banner) banner.t -= dt;
      pulse *= Math.pow(.9, dt / 16); bigFlash *= Math.pow(.92, dt / 16);
      pollPad();
      if (!over && !paused && !flashRows.length && !document.hidden && cur) {
        // auto-repeat for the held direction
        if (lastDir && held[lastDir] && now >= rep[lastDir]) {
          while (now >= rep[lastDir]) { if (!move(lastDir === 'left' ? -1 : 1)) { rep[lastDir] = now + ARR; break; } rep[lastDir] += ARR; }
        }
        // gravity and the lock delay
        if (grounded()) {
          lockT += dt; gravAcc = 0;
          // free to slide for half a second, even held down : that is how a piece is turned into a hole (Mel, 10/12/2026)
          if (lockT >= LOCK || (resets >= MAXRESET && lockT >= 60)) lock();
        } else {
          lockT = 0; gravAcc += dt;
          while (gravAcc >= gravity() && !grounded()) { gravAcc -= gravity(); cur.y++; if (held.down) score += 1; }
        }
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    reset(); raf = requestAnimationFrame(loop);
    PNL._blocks = () => ({ k: cur.k, x: cur.x, y: cur.y, r: cur.r, hold, queue: [...queue], lines, score, over });
    PNL._blocksView = () => ({ board: board.map(r => r.map(Boolean)), k: cur.k, m: cur.m.map(r => r.map(Boolean)), x: cur.x, y: cur.y, r: cur.r, queue: [...queue], hold, lines, level, score, over, clearing: flashRows.length > 0 });
    return () => { cancelAnimationFrame(raf); chip.stop(); removeEventListener('keydown', onDown); removeEventListener('keyup', onUp); };
  }
};

// ---------- "Ricochet Hearts" : Ada's song for Arkaneon (E minor, Em C G D, four on the floor) ----------
PNL.songs.arkaneon = {
  name: 'Ricochet Hearts', bpm: 128, bars: 8,
  roots: [40, 48, 43, 50],                                   // E2 C3 G2 D3
  chords: [[64, 67, 71], [60, 64, 67], [67, 71, 74], [62, 66, 69]],
  lead: [
    [[0, 76, 2], [2, 79, 2], [4, 83, 2], [6, 79, 2], [8, 76, 2], [10, 74, 2], [12, 76, 4]],
    [[0, 72, 2], [2, 76, 2], [4, 79, 2], [6, 76, 2], [8, 72, 2], [10, 71, 2], [12, 72, 2], [14, 74, 2]],
    [[0, 74, 2], [2, 79, 2], [4, 83, 3], [7, 81, 1], [8, 79, 2], [10, 78, 2], [12, 79, 4]],
    [[0, 78, 2], [2, 74, 2], [4, 81, 4], [8, 78, 2], [10, 76, 2], [12, 74, 2], [14, 71, 2]],
  ],
  chordNow(chip) { return this.chords[Math.floor(chip.step / 16) % 4]; },
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur;
    const second = bar >= 4;
    if (s % 2 === 0) chip.tone('triangle', this.roots[c] + (s % 4 ? 12 : 0), t, sd * 1.7, .32);
    if (s % 4 === 0) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    if (s % 2 === 1) chip.hat(t);
    // first half : the melody ; second half : the melody answers itself an octave lower, arpeggios on top
    for (const [st, m, len] of this.lead[c]) if (st === s) chip.tone('square', m - (second ? 12 : 0), t, len * sd * .95, .06);
    if (second || chip.level >= 3) chip.tone('square', this.chords[c][(s >> 1) % 3] + 12, t, sd * .7, .02);
  },
};

// =====================================================================
// Arkaneon : Mel's Arkanoid from the old broken PC her dad brought home,
// reborn in neon. Every brick you break plays a note of the song's chord,
// higher and higher while the ball keeps bouncing without the paddle.
// =====================================================================
PNL.arkaneon = body => {
  body.innerHTML = `
    <div class="howto">
      <p class="howto-title">How to play</p>
      <ol>
        <li>Move the paddle and keep the ball alive. Break every brick to clear the level.</li>
        <li><b>Mouse</b> or <b>← →</b> to move. <b>Click</b> or <b>Space</b> to launch the ball (and shoot, with the laser). <b>P</b> pause, <b>M</b> music.</li>
        <li>Your first click grabs the mouse, so it can't leave the game. <b>Esc</b> lets it go.</li>
        <li>With a controller : stick or d-pad to move, <b>A</b> or <b>R2</b> to launch and shoot, <b>Start</b> pause. Hold it and the laser keeps firing.</li>
        <li>Catch the falling capsules : <b class="cap-w">W</b> wide paddle, <b class="cap-m">M</b> three balls, <b class="cap-l">L</b> laser, <b class="cap-s">S</b> slow ball, <b class="cap-c">C</b> catch, <b class="cap-h">♥</b> one more life.</li>
        <li>Every brick plays a note. Chain them without touching the paddle and the notes climb. 🎶</li>
      </ol>
      <label class="hard"><input type="checkbox" class="music"${localStorage.getItem('pnl-music-off') === '1' ? '' : ' checked'}> Music</label>
      <button class="button start" type="button">Start</button>
      <p class="pad-hint">or press Start or A on your controller</p>
      ${PNL.hs.slot('arkaneon')}
    </div>`;
  PNL.hs.fill(body, 'arkaneon');
  let stop = () => {};
  const stopWait = PNL.padStart(body);
  body.querySelector('.start').onclick = () => { stopWait(); stop = game(body.querySelector('.music').checked); };
  return () => { stopWait(); stop(); };

  function game(withMusic) {
    body.innerHTML = `
      <canvas class="ark-canvas" aria-label="Arkaneon"></canvas>
      <p class="hint">Mouse, keyboard or controller. <b class="mute-hint"></b></p>`;
    const cv = body.querySelector('canvas'), W = 480, H = 560, g = PNL.hidpi(cv, W, H);
    const bg = PNL.bg('assets/img/games/arkaneon-bg.jpg');
    let clock = 0;
    const COLS = 13, BW = 34, BH = 16, BX = (W - COLS * BW) / 2, BY = 70;
    const COLORS = { 1: '#00F0FF', 2: '#FF2E88', 3: '#B026FF', 4: '#2E6BFF', 5: '#FF1FD1', 6: '#FF2E6E', S: '#E8F0FF' };
    const CAPS = { W: '#48E5FF', M: '#FF5FB8', L: '#FF4D6D', S: '#3FA9FF', C: '#B58CFF', H: '#FFB8E6' };
    const LEVELS = PNL.arkLevels;
    const chip = new PNL.Chip(PNL.track('arkaneon', 0));   // one song per level : four levels, four songs
    chip.setMuted(!withMusic);
    const muteHint = body.querySelector('.mute-hint');
    const showMute = () => { muteHint.textContent = chip.muted ? 'Music off (M)' : '♪ ' + chip.song.name + ' (M)'; };
    showMute();

    let bricks, balls, caps, bolts, parts, pad, score, lives, level, loop = 0, combo = 0;
    let best = +localStorage.getItem('pnl-ark-best') || 0, over = false, paused = false, cleared = 0;
    const PADSPEED = .95;   // pixels per millisecond at full speed
    let holdT = 0;
    let raf = 0, last = 0, pulse = 0, pulseColor = '#48E5FF', keyL = false, keyR = false, padPrev = null;
    const timers = { W: 0, L: 0, S: 0, C: 0 };
    let wave = -1;   // ms since the last kick : a ring of light runs out from the middle of the wall
    chip.onBeat = kind => { pulse = kind === 'kick' ? 1 : .8; pulseColor = kind === 'kick' ? '#48E5FF' : '#FF5FB8'; if (kind === 'kick') wave = 0; };

    const speed = () => Math.min(.62, .34 + (level - 1) * .03 + loop * .05) * (timers.S > 0 ? .65 : 1);
    const padW = () => timers.W > 0 ? 130 : 84;
    const build = () => {
      const map = LEVELS[(level - 1) % LEVELS.length];
      bricks = [];
      map.forEach((row, r) => [...row].forEach((ch, c) => {
        if (ch === '.') return;
        bricks.push({ x: BX + c * BW, y: BY + r * BH, c, r, k: ch, hp: ch === 'S' ? 2 : 1, hit: 0 });
      }));
    };
    const newBall = () => ({ x: pad.x, y: pad.y - 7, vx: 0, vy: 0, r: 6, stuck: true, off: 0 });
    const resetPad = () => { pad = { x: W / 2, y: H - 34, tx: W / 2 }; balls = [newBall()]; caps = []; bolts = []; combo = 0; };
    const start = () => {
      score = 0; lives = 3; level = 1; loop = 0; over = false; paused = false; parts = [];
      Object.keys(timers).forEach(k => timers[k] = 0);
      chip.level = 1; chip.setSong(PNL.track('arkaneon', 0)); chip.bpm = chip.song.bpm; showMute();
      build(); resetPad(); chip.start();
      PNL.hs.hide(body); PNL.hs.load('arkaneon');
    };
    const launch = () => {
      let any = false;
      balls.forEach(b => {
        if (!b.stuck) return; any = true; b.stuck = false;
        const a = (b.off / (padW() / 2)) * .9 || -.35;
        b.vx = Math.sin(a) * speed(); b.vy = -Math.cos(a) * speed();
      });
      if (!any && timers.L > 0 && bolts.length < 6) {
        const w = padW() / 2 - 4;
        bolts.push({ x: pad.x - w, y: pad.y - 6 }, { x: pad.x + w, y: pad.y - 6 }); laserShots++; laserCd = 200;
        chip.tone('square', 88, chip.a.currentTime, .05, .03);
      }
    };
    const burst = (x, y, color, n = 10) => {
      for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * .5, vy: (Math.random() - .7) * .5, life: 500 + Math.random() * 300, color });
    };
    const breakNote = () => {
      // the chord playing right now, climbing with the combo
      const ch = chip.song.chordNow(chip);
      const m = ch[combo % 3] + 12 * Math.min(2, Math.floor(combo / 3));
      chip.tone('square', m, chip.a.currentTime + .005, .12, .08);
      combo++;
    };
    const hitBrick = (br, ball) => {
      br.hit = 1;
      if (--br.hp > 0) { chip.tone('triangle', 76, chip.a.currentTime, .06, .12); return; }
      bricks.splice(bricks.indexOf(br), 1);
      score += (br.k === 'S' ? 100 : 50) * level;
      breakNote(); burst(br.x + BW / 2, br.y + BH / 2, COLORS[br.k]);
      if (Math.random() < .13) {
        const kinds = Object.keys(CAPS), k = kinds[Math.random() * kinds.length | 0];
        if (k !== 'H' || Math.random() < .4) caps.push({ x: br.x + BW / 2, y: br.y + BH / 2, k });
      }
      if (!bricks.length) levelUp();
    };
    const levelUp = () => {
      const ch = chip.song.chordNow(chip);
      chip.arp([ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24, ch[1] + 24, ch[2] + 24], .09);
      cleared = 1400; level++;
      if ((level - 1) % LEVELS.length === 0) loop++;
      chip.level = level; chip.setSong(PNL.track('arkaneon', level - 1)); chip.bpm = Math.min(168, chip.song.bpm + (level - 1) * 5); showMute();
      build(); resetPad();
    };
    PNL._arkPower = k => power(k);
    const power = k => {
      chip.arp([84, 88, 91], .05);
      if (k === 'M') {
        const src = balls.find(b => !b.stuck) || balls[0];
        if (src.stuck) launch();
        const s = speed();
        [-.5, .5].forEach(a => balls.push({ x: src.x, y: src.y, r: 6, stuck: false, off: 0, vx: Math.sin(a) * s, vy: -Math.cos(a) * s }));
      } else if (k === 'H') lives = Math.min(6, lives + 1);
      else timers[k] = k === 'W' ? 15000 : 10000;
      if (k === 'S') balls.forEach(b => { const s = Math.hypot(b.vx, b.vy); if (s) { b.vx *= speed() / s; b.vy *= speed() / s; } });
    };
    const loseBall = () => {
      lives--; combo = 0;
      chip.tone('sawtooth', 50, chip.a.currentTime, .4, .12);
      PNL.glitch && PNL.glitch(cv);
      if (lives <= 0) {
        over = true; chip.stop();
        chip.tone('sawtooth', 45, chip.a.currentTime + .25, .7, .12);
        if (score > best) { best = score; localStorage.setItem('pnl-ark-best', best); }
        PNL.hs.over(body, cv, 'arkaneon', score, 'Click, Space or A to play again');
      } else { Object.keys(timers).forEach(k => timers[k] = 0); resetPad(); }
    };

    // ---------- physics, in small steps so the ball never slips through a brick ----------
    const stepBall = (b, dt) => {
      if (b.stuck) { b.x = pad.x + b.off; b.y = pad.y - b.r - 1; return; }
      const sp = Math.hypot(b.vx, b.vy), n = Math.max(1, Math.ceil(sp * dt / 3));
      for (let i = 0; i < n; i++) {
        const px = b.x, py = b.y;
        b.x += b.vx * dt / n; b.y += b.vy * dt / n;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); chip.tone('triangle', 64, chip.a.currentTime, .03, .05); }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); chip.tone('triangle', 64, chip.a.currentTime, .03, .05); }
        if (b.y < 50 + b.r) { b.y = 50 + b.r; b.vy = Math.abs(b.vy); }
        // the paddle : where it lands decides the angle
        const pw = padW();
        if (b.vy > 0 && b.y + b.r >= pad.y && b.y - b.r <= pad.y + 12 && b.x >= pad.x - pw / 2 - b.r && b.x <= pad.x + pw / 2 + b.r) {
          const rel = Math.max(-1, Math.min(1, (b.x - pad.x) / (pw / 2)));
          const a = rel * 1.05, s = speed();
          b.vx = Math.sin(a) * s; b.vy = -Math.cos(a) * s; b.y = pad.y - b.r - 1;
          combo = 0; pulse = Math.max(pulse, .6);
          chip.tone('triangle', 52, chip.a.currentTime, .08, .3);
          if (timers.C > 0) { b.stuck = true; b.off = b.x - pad.x; }
          return;
        }
        // bricks : bounce off the side we came from
        for (const br of bricks) {
          if (b.x + b.r < br.x || b.x - b.r > br.x + BW || b.y + b.r < br.y || b.y - b.r > br.y + BH) continue;
          const fromSide = px + b.r <= br.x || px - b.r >= br.x + BW;
          if (fromSide) b.vx = -b.vx; else b.vy = -b.vy;
          b.x = px; b.y = py;
          hitBrick(br, b);
          // the ball speeds up a little with every brick
          const s = Math.hypot(b.vx, b.vy), want = Math.min(s * 1.004, speed() * 1.25);
          b.vx *= want / s; b.vy *= want / s;
          return;
        }
      }
    };
    // the controller is read every frame, playing or not : Start and A also work on the pause and game over screens
    let padDir = 0;
    const keyDir = () => (keyR ? 1 : 0) - (keyL ? 1 : 0);
    const readPad = () => {
      const now = {}; padDir = 0;
      for (const p of PNL.pad.pads()) {
        const x = p.axes[0] || 0;
        if (Math.abs(x) > .25) padDir = Math.sign(x) * Math.min(1, (Math.abs(x) - .25) / .6);
        if (p.buttons[14]?.pressed) padDir = -1; if (p.buttons[15]?.pressed) padDir = 1;
        // A, B, X, Y and R2 (the right trigger) launch and shoot
        if ([0, 1, 2, 3].some(i => p.buttons[i]?.pressed) || (p.buttons[7] && (p.buttons[7].pressed || p.buttons[7].value > .3))) now.a = 1;
        if (p.buttons[9]?.pressed) now.start = 1;
      }
      fireHeld.pad = !!now.a && !!padPrev;   // the press that launched the game doesn't count
      if (padPrev) { if (now.a && !padPrev.a) act('fire'); if (now.start && !padPrev.start) act('pause'); }
      padPrev = now;
    };
    // holding the button keeps the laser firing by itself
    const fireHeld = { key: false, pad: false, mouse: false };
    let laserCd = 0, laserShots = 0;
    const update = dt => {
      Object.keys(timers).forEach(k => timers[k] = Math.max(0, timers[k] - dt));
      laserCd -= dt;
      if ((fireHeld.key || fireHeld.pad || fireHeld.mouse) && timers.L > 0 && laserCd <= 0 && !balls.some(b => b.stuck)) { launch(); laserCd = 200; }
      // the paddle follows the mouse, the keys or the controller
      const pw = padW();
      const dir = keyDir() || padDir;
      // keys and controller : a quick start that reaches full speed in 0.18 s (the court in about half a second)
      if (dir) {
        holdT += dt;
        pad.x += dir * (.5 + .5 * Math.min(1, holdT / 180)) * PADSPEED * dt; pad.tx = pad.x;
      } else {
        holdT = 0;
        pad.x += (pad.tx - pad.x) * Math.min(1, dt / 28);   // the mouse : followed closely, without jumps
      }
      pad.x = Math.max(pw / 2, Math.min(W - pw / 2, pad.x)); pad.tx = Math.max(pw / 2, Math.min(W - pw / 2, pad.tx));
      balls.forEach(b => stepBall(b, dt));
      balls = balls.filter(b => b.y - b.r < H);
      if (!balls.length) { loseBall(); return; }
      caps.forEach(c => { c.y += .13 * dt; });
      caps = caps.filter(c => {
        if (c.y > pad.y - 6 && c.y < pad.y + 14 && Math.abs(c.x - pad.x) < pw / 2 + 12) { power(c.k); return false; }
        return c.y < H + 10;
      });
      bolts.forEach(bo => { bo.y -= .9 * dt; });
      bolts = bolts.filter(bo => {
        const br = bricks.find(br => bo.x >= br.x && bo.x <= br.x + BW && bo.y >= br.y && bo.y <= br.y + BH);
        if (br) { hitBrick(br); return false; }
        return bo.y > 50;
      });
      parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .0009 * dt; p.life -= dt; });
      parts = parts.filter(p => p.life > 0);
      bricks.forEach(br => br.hit = Math.max(0, br.hit - dt / 200));
    };

    // ---------- drawing ----------
    const txt = (t, x, y, size, color, align = 'left') => { g.font = `700 ${size}px Silkscreen, monospace`; g.textAlign = align; g.textBaseline = 'top'; g.fillStyle = color; g.fillText(t, x, y); };
    const draw = () => {
      PNL.drawBg(g, bg, W, H, clock, pulse, .72);
      g.fillStyle = 'rgba(8,6,24,.55)'; g.fillRect(0, 0, W, 48);
      // the frame breathes with the beat
      g.strokeStyle = pulseColor; g.globalAlpha = .4 + .6 * pulse; g.lineWidth = 2;
      PNL.halo(g, 'frame', 1, 49, W - 2, H - 50, pulseColor, 8 + 20 * pulse, PNL.framePaint, .75);
      g.strokeRect(1, 49, W - 2, H - 50); g.globalAlpha = 1;
      // HUD
      txt('SCORE', 12, 8, 10, '#B4A9D8'); txt(String(score), 12, 22, 16, '#48E5FF');
      txt('LEVEL', W / 2, 8, 10, '#B4A9D8', 'center'); txt(String(level), W / 2, 22, 16, '#FF5FB8', 'center');
      txt('BEST', W - 12, 8, 10, '#B4A9D8', 'right'); txt(String(best), W - 12, 22, 16, '#48E5FF', 'right');
      for (let i = 0; i < lives - 1; i++) { g.fillStyle = '#FF5FB8'; g.fillRect(110 + i * 22, 28, 16, 5); }
      // bricks : the level's mood flows across the wall in a diagonal, and each kick sends a ring of light through it
      const mood = PNL.arkMoods[(level - 1) % PNL.arkMoods.length].stops;
      const cx = W / 2, cy = BY + 4 * BH, radius = wave * .55;
      for (const br of bricks) {
        let col;
        if (br.k === 'S') col = br.hp === 1 ? '#7F86A8' : '#E8F0FF';
        else col = PNL.gradAt(mood, br.c / COLS * .55 + br.r / 9 * .45 - clock / 7000);
        const d = Math.hypot(br.x + BW / 2 - cx, br.y + BH / 2 - cy);
        const ring = wave >= 0 ? Math.max(0, 1 - Math.abs(d - radius) / 34) * (1 - wave / 900) : 0;
        PNL.tile(g, br.x + 1, br.y + 1, BW - 2, BH - 2, col, 4 + 10 * pulse + br.hit * 14 + ring * 16, Math.max(pulse * .3, br.hit, ring * .9));
      }
      // capsules
      for (const c of caps) {
        PNL.halo(g, 'box', c.x - 13, c.y - 6, 26, 12, CAPS[c.k], 12, PNL.boxPaint);
        g.fillStyle = CAPS[c.k]; g.fillRect(c.x - 13, c.y - 6, 26, 12);
        txt(c.k === 'H' ? '♥' : c.k, c.x, c.y - 5, 10, '#0B0820', 'center');
      }
      // lasers
      g.fillStyle = '#FF4D6D';
      for (const bo of bolts) { PNL.halo(g, 'box', bo.x - 1.5, bo.y - 10, 3, 10, '#FF4D6D', 10, PNL.boxPaint); g.fillRect(bo.x - 1.5, bo.y - 10, 3, 10); }
      // the paddle
      const pw = padW(), pc = timers.L > 0 ? '#FF4D6D' : timers.C > 0 ? '#B58CFF' : '#48E5FF';
      PNL.tile(g, pad.x - pw / 2, pad.y, pw, 12, pc, 14 + 10 * pulse, pulse * .4);
      PNL.tile(g, pad.x - pw / 2, pad.y, 10, 12, '#FF5FB8', 8, 0); PNL.tile(g, pad.x + pw / 2 - 10, pad.y, 10, 12, '#FF5FB8', 8, 0);
      // balls
      for (const b of balls) { PNL.halo(g, 'box', b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, '#fff', 14, PNL.boxPaint); g.fillStyle = '#F2FBFF'; g.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); }
      // sparks
      for (const p of parts) { g.globalAlpha = Math.max(0, p.life / 800); g.fillStyle = p.color; g.fillRect(p.x, p.y, 3, 3); }
      g.globalAlpha = 1;
      if (combo >= 4) txt('COMBO ×' + combo, W / 2, H - 22, 10, '#FF5FB8', 'center');
      if (cleared > 0) txt('LEVEL ' + level, W / 2, H / 2 - 20, 26, '#48E5FF', 'center');
      if (balls.some(b => b.stuck) && !over && !paused && cleared <= 0) txt('CLICK, SPACE OR A TO LAUNCH', W / 2, H / 2 + 40, 11, '#F2EDFF', 'center');
      if (paused || over) {
        g.fillStyle = 'rgba(11,8,32,.75)'; g.fillRect(0, H / 2 - 44, W, 88);
        txt(over ? 'GAME OVER' : 'PAUSE', W / 2, H / 2 - 30, 24, over ? '#FF5FB8' : '#48E5FF', 'center');
        txt(over ? 'Click, Space or A to play again' : 'P or Start', W / 2, H / 2 + 6, 11, '#F2EDFF', 'center');
      }
    };
    let frames = 0;
    const frame = now => {
      frames++;
      const dt = Math.min(40, now - (last || now)); last = now; clock += dt;
      pulse *= Math.pow(.9, dt / 16);
      if (wave >= 0) { wave += dt; if (wave > 900) wave = -1; }
      if (cleared > 0) cleared -= dt;
      readPad();
      if (!over && !paused && !document.hidden) update(dt);
      draw();
      raf = requestAnimationFrame(frame);
    };

    // ---------- input ----------
    const act = k => {
      if (over && PNL.hs.busy()) return;   // the press that typed the name doesn't start a game
      if (k === 'pause') { if (over) { start(); return; } paused = !paused; paused ? chip.stop() : chip.start(); return; }
      if (k === 'fire') { if (over) { start(); return; } if (!paused) launch(); }
    };
    const onKey = e => {
      if (e.key === 'ArrowLeft') { keyL = e.type === 'keydown'; e.preventDefault(); }
      if (e.key === 'ArrowRight') { keyR = e.type === 'keydown'; e.preventDefault(); }
      if (e.key === ' ') fireHeld.key = e.type === 'keydown';
      if (e.type !== 'keydown') return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) act('fire'); }
      if (e.key === 'p' || e.key === 'P') act('pause');
      if (e.key === 'm' || e.key === 'M') { chip.setMuted(!chip.muted); showMute(); }
    };
    // the mouse : grabbed by the game after the first click (pointer lock), so it never leaves the frame.
    // Not grabbed yet, it still follows the mouse anywhere on the page, held inside the court.
    const onMove = e => {
      const r = cv.getBoundingClientRect();
      if (document.pointerLockElement === cv) pad.tx += e.movementX * .7 * W / r.width;   // a gentler mouse once grabbed
      else pad.tx = (e.clientX - r.left) * W / r.width;
    };
    addEventListener('keydown', onKey); addEventListener('keyup', onKey);
    document.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerdown', e => {
      if (document.pointerLockElement !== cv) { try { const p = cv.requestPointerLock(); p && p.catch && p.catch(() => {}); } catch (err) { } }
      fireHeld.mouse = true; act('fire');
    });
    const mouseUp = () => { fireHeld.mouse = false; };
    addEventListener('pointerup', mouseUp);
    // a window for our tests : what the game holds right now
    PNL._ark = () => ({ laserShots, laser: Math.round(timers.L), balls: balls.map(b => [Math.round(b.x), Math.round(b.y), b.stuck]), pad: Math.round(pad.x), bricks: bricks.length, score, lives, level, over, paused, frames });
    start(); raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); chip.stop(); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey);
      document.removeEventListener('pointermove', onMove); removeEventListener('pointerup', mouseUp);
      if (document.pointerLockElement === cv) document.exitPointerLock();
    };
  }
};

// ---------- "Swarm March" : Ada's song for Neon Swarm (C minor, Cm Bb Ab G). The bass walks down four notes,
// like a heartbeat, and the swarm steps on every quarter note. Fewer invaders, faster song, faster swarm. ----------
PNL.songs.swarm = {
  name: 'Swarm March', bpm: 108, bars: 8,
  walk: [36, 34, 32, 31],                                      // C2 Bb1 Ab1 G1 : one per quarter note
  chords: [[60, 63, 67], [58, 62, 65], [56, 60, 63], [55, 59, 62]],
  lead: [
    [[0, 72, 3], [3, 75, 3], [6, 79, 2], [8, 77, 4], [12, 75, 4]],
    [[0, 74, 3], [3, 77, 3], [6, 82, 2], [8, 80, 4], [12, 77, 4]],
    [[0, 72, 3], [3, 75, 3], [6, 80, 2], [8, 79, 4], [12, 75, 4]],
    [[0, 74, 4], [4, 71, 4], [8, 67, 4], [12, 71, 4]],
  ],
  chordNow(chip) { return this.chords[Math.floor(chip.step / 16) % 4]; },
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur;
    // the march : a deep note on every quarter, and the swarm takes a step with it
    if (s % 4 === 0) { chip.tone('square', this.walk[s / 4], t, sd * 2.2, .16); chip.tone('triangle', this.walk[s / 4] + 12, t, sd * 2.2, .2); chip.beat(t, 'march'); }
    if (s === 0 || s === 8) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    if (s % 2 === 1) chip.hat(t);
    if (bar >= 4) for (const [st, m, len] of this.lead[c]) if (st === s) chip.tone('square', m, t, len * sd * .9, .05, .3);
    if (bar >= 4 || chip.level >= 2) if (s % 2 === 0) chip.tone('square', this.chords[c][(s >> 1) % 3] + 12, t, sd * .6, .018);
  },
};

// =====================================================================
// Neon Swarm (name to choose with Mel) : waves of invaders in neon.
// Our own sprites, drawn pixel by pixel and lit like neon tubes.
// =====================================================================
PNL.swarm = body => {
  body.innerHTML = `
    <div class="howto">
      <p class="howto-title">How to play</p>
      <ol>
        <li>The swarm comes down step by step. Shoot them all before they reach the ground.</li>
        <li><b>← →</b> or <b>mouse</b> to move, <b>Space</b>, <b>↑</b> or <b>click</b> to shoot, <b>P</b> pause, <b>M</b> music.</li>
        <li>With a controller : stick or d-pad to move, <b>A</b> or <b>R2</b> to shoot, <b>Start</b> pause.</li>
        <li>Hold the button (or Space, or the mouse) and it keeps shooting by itself.</li>
        <li>Hide behind the shields. Hit the saucer at the top for a bonus.</li>
        <li>The swarm walks on my song. The fewer they are, the faster it plays. 💓</li>
      </ol>
      <label class="hard"><input type="checkbox" class="music"${localStorage.getItem('pnl-music-off') === '1' ? '' : ' checked'}> Music</label>
      <button class="button start" type="button">Start</button>
      <p class="pad-hint">or press Start or A on your controller</p>
      ${PNL.hs.slot('swarm')}
    </div>`;
  PNL.hs.fill(body, 'swarm');
  let stop = () => {};
  const stopWait = PNL.padStart(body);
  body.querySelector('.start').onclick = () => { stopWait(); stop = game(body.querySelector('.music').checked); };
  return () => { stopWait(); stop(); };

  function game(withMusic) {
    body.innerHTML = `
      <canvas class="ark-canvas" aria-label="Neon Swarm"></canvas>
      <div class="touch-row"><button data-k="left">◀</button><button data-k="fire">✦</button><button data-k="right">▶</button></div>
      <p class="hint">Keyboard, mouse or controller. <b class="mute-hint"></b></p>`;
    const cv = body.querySelector('canvas'), W = 480, H = 560, g = PNL.hidpi(cv, W, H);
    const bg = PNL.bg('assets/img/games/swarm-bg.jpg');
    const P = 3;   // one sprite pixel = 3 screen pixels
    const SPRITES = {
      jelly: [['..#####..', '.#######.', '##.###.##', '#########', '.#.#.#.#.', '#.#...#.#'],
              ['..#####..', '.#######.', '##.###.##', '#########', '.#.#.#.#.', '.#.#.#.#.']],
      bug:   [['#.......#', '.#.###.#.', '.#######.', '##.###.##', '#########', '..#...#..', '.#.....#.'],
              ['#.......#', '.#.###.#.', '.#######.', '##.###.##', '#########', '..#...#..', '#.......#']],
      eye:   [['...###...', '.#######.', '###...###', '##..#..##', '###...###', '.#######.', '#.#...#.#'],
              ['...###...', '.#######.', '###...###', '##..#..##', '###...###', '.#######.', '.#.#.#.#.']],
      ship:  [['......#......', '.....###.....', '.....###.....', '.###########.', '#############', '#############', '##.##...##.##']],
      ufo:   [['....#####....', '..#########..', '.##.##.##.##.', '#############', '..##.....##..']],
    };
    const ROWS = [['eye', '#FF1FD1', 30], ['bug', '#B026FF', 20], ['bug', '#B026FF', 20], ['jelly', '#00F0FF', 10], ['jelly', '#00F0FF', 10]];
    // each sprite is drawn once into its own little canvas, already glowing, then just stamped
    const cache = {};
    const sprite = (name, frame, color) => {
      const key = name + frame + color;
      if (cache[key]) return cache[key];
      const rows = SPRITES[name][frame], pad = 10, c = document.createElement('canvas');
      c.width = (rows[0].length * P + pad * 2) * 2; c.height = (rows.length * P + pad * 2) * 2;
      const x = c.getContext('2d'); x.scale(2, 2);
      for (const [blur, col] of [[9, color], [2, PNL.shade(color, .55)]]) {
        x.shadowColor = color; x.shadowBlur = blur; x.fillStyle = col;
        rows.forEach((r, yy) => [...r].forEach((ch, xx) => { if (ch === '#') x.fillRect(pad + xx * P, pad + yy * P, P, P); }));
      }
      return (cache[key] = { c, w: rows[0].length * P, h: rows.length * P, pad });
    };
    const stamp = (name, frame, color, x, y, alpha = 1, extra = 0) => {
      const s = sprite(name, frame, color);
      g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = 'lighter';
      g.drawImage(s.c, x - s.pad, y - s.pad, s.w + s.pad * 2, s.h + s.pad * 2);
      if (extra > .05) { g.globalAlpha = extra; g.drawImage(s.c, x - s.pad, y - s.pad, s.w + s.pad * 2, s.h + s.pad * 2); }
      g.restore();
    };

    const chip = new PNL.Chip(PNL.track('swarm', 0));   // one march per wave, four in turn
    chip.setMuted(!withMusic);
    const muteHint = body.querySelector('.mute-hint');
    const showMute = () => { muteHint.textContent = chip.muted ? 'Music off (M)' : '♪ ' + chip.song.name + ' (M)'; };
    showMute();
    chip.pew = () => {
      const a = chip.a, t = a.currentTime, o = a.createOscillator(), gg = a.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(280, t + .12);
      gg.gain.setValueAtTime(.035, t); gg.gain.exponentialRampToValueAtTime(.0008, t + .13);
      o.connect(gg).connect(chip.out); o.start(t); o.stop(t + .15);
    };

    let swarm, dirX, frame, bullets, shots, bunkers, ufo, parts, ship, lives, score, level, total;
    let best = +localStorage.getItem('pnl-swarm-best') || 0, over = false, paused = false, dying = 0, cleared = 0;
    let raf = 0, last = 0, clock = 0, pulse = 0, pulseColor = '#00F0FF', shake = 0, keyL = false, keyR = false, padPrev = null, padDir = 0, holdT = 0;

    const tempo = () => chip.song.bpm + (level - 1) * 6 + (1 - swarm.length / total) * 110;
    const wave = () => {
      swarm = []; frame = 0; dirX = 1;
      const top = 80 + Math.min(4, level - 1) * 14;
      ROWS.forEach(([name, color, pts], r) => { for (let c = 0; c < 9; c++) swarm.push({ name, color, pts, x: 54 + c * 40, y: top + r * 32, hit: 0 }); });
      total = swarm.length; bullets = []; shots = []; ufo = null;
      chip.level = level; chip.setSong(PNL.track('swarm', level - 1)); chip.bpm = tempo(); showMute();
    };
    const bunkerCv = document.createElement('canvas'); bunkerCv.width = W * 2; bunkerCv.height = 120;
    let bunkerDirty = true;
    const makeBunkers = () => {
      bunkers = []; bunkerDirty = true;
      const shape = ['..######..', '.########.', '##########', '##########', '###....###', '##......##'];
      for (let b = 0; b < 4; b++) {
        const bx = 48 + b * 112;
        shape.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '#') for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++) bunkers.push({ x: bx + x * 6 + sx * 3, y: H - 120 + y * 6 + sy * 3, on: true }); }));
      }
    };
    const start = () => {
      score = 0; lives = 3; level = 1; over = false; paused = false; dying = 0; parts = [];
      ship = { x: W / 2, y: H - 46, tx: W / 2 };
      wave(); makeBunkers(); chip.start();
      PNL.hs.hide(body); PNL.hs.load('swarm');
    };
    const burst = (x, y, color, n = 14, sp = .35) => {
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = Math.random() * sp; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 400 + Math.random() * 400, color }); }
    };
    // a press shoots at once ; holding keeps shooting by itself (Mel's thumb says thank you)
    const AUTO = 230;   // ms between two shots while held
    let fireCd = 0, fired = 0;
    const held = { key: false, pad: false, mouse: false };
    const shoot = () => {
      if (paused || dying || shots.length >= 2) return;
      shots.push({ x: ship.x, y: ship.y - 4 }); chip.pew(); fireCd = AUTO; fired++;
    };
    const fire = () => { if (over) { if (!PNL.hs.busy()) start(); return; } shoot(); };

    // the swarm steps on the march of the song
    chip.onBeat = kind => {
      if (kind === 'kick') { pulse = 1; pulseColor = '#00F0FF'; }
      else if (kind === 'snare') { pulse = .8; pulseColor = '#FF1FD1'; }
      else if (kind === 'march' && !over && !paused && !dying && swarm.length) march();
    };
    const march = () => {
      frame ^= 1;
      const minX = Math.min(...swarm.map(s => s.x)), maxX = Math.max(...swarm.map(s => s.x + 27));
      if ((dirX > 0 && maxX + 10 > W - 10) || (dirX < 0 && minX - 10 < 10)) { dirX = -dirX; swarm.forEach(s => s.y += 14); }
      else swarm.forEach(s => s.x += dirX * 10);
      // the ones at the bottom of each column may shoot back
      const front = {};
      swarm.forEach(s => { const col = Math.round(s.x / 10); if (!front[col] || s.y > front[col].y) front[col] = s; });
      const shooters = Object.values(front), chance = .18 + level * .05;
      if (bullets.length < 2 + level && Math.random() < chance) { const s = shooters[Math.random() * shooters.length | 0]; bullets.push({ x: s.x + 13, y: s.y + 20, k: Math.random() < .5 }); }
      if (!ufo && Math.random() < .04) ufo = { x: dirX > 0 ? -40 : W + 40, v: dirX > 0 ? .09 : -.09 };
      if (swarm.some(s => s.y + 20 >= ship.y - 6)) { lives = 1; hitShip(); }
    };
    const hitShip = () => {
      if (dying) return;
      lives--; dying = 1300; shake = 1; burst(ship.x, ship.y + 8, '#00F0FF', 30, .45); burst(ship.x, ship.y + 8, '#FFFFFF', 12, .3);
      chip.hit(chip.a.currentTime, 300, .35, .6); chip.tone('sawtooth', 40, chip.a.currentTime, .7, .15);
      bullets = [];
      if (lives <= 0) {
        over = true; chip.stop();
        if (score > best) { best = score; localStorage.setItem('pnl-swarm-best', best); }
        PNL.glitch && PNL.glitch(cv);
        PNL.hs.over(body, cv, 'swarm', score, 'Start, A, Space or click to play again');
      }
    };
    const kill = s => {
      swarm.splice(swarm.indexOf(s), 1);
      score += s.pts * level; burst(s.x + 13, s.y + 10, s.color);
      const ch = chip.song.chordNow(chip);
      chip.tone('square', ch[(total - swarm.length) % 3] + 12, chip.a.currentTime + .005, .1, .07);
      chip.hit(chip.a.currentTime, 2000, .08, .12);
      chip.bpm = tempo();
      if (!swarm.length) {
        chip.arp([ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24, ch[1] + 24], .08);
        cleared = 1500; level++; wave();
      }
    };
    const hitBunker = (x, y, r) => {
      let any = false;
      for (const b of bunkers) if (b.on && Math.abs(b.x + 1.5 - x) < r && Math.abs(b.y + 1.5 - y) < r) { b.on = false; any = true; }
      if (any) bunkerDirty = true;
      return any;
    };

    const update = dt => {
      fireCd -= dt;
      if ((held.key || held.pad || held.mouse) && fireCd <= 0) shoot();
      // the ship : keys and controller with a quick start, or the mouse
      const dir = ((keyR ? 1 : 0) - (keyL ? 1 : 0)) || padDir;
      if (!dying) {
        if (dir) { holdT += dt; ship.x += dir * (.45 + .4 * Math.min(1, holdT / 160)) * dt; ship.tx = ship.x; }
        else { holdT = 0; ship.x += (ship.tx - ship.x) * Math.min(1, dt / 30); }
        ship.x = Math.max(24, Math.min(W - 24, ship.x)); ship.tx = Math.max(24, Math.min(W - 24, ship.tx));
      } else { dying -= dt; if (dying <= 0) { dying = 0; ship.x = ship.tx = W / 2; } }
      // our shots
      shots.forEach(s => s.y -= .75 * dt);
      shots = shots.filter(s => {
        if (s.y < 50) return false;
        if (hitBunker(s.x, s.y, 4)) return false;
        const hit = swarm.find(v => s.x >= v.x - 2 && s.x <= v.x + 29 && s.y >= v.y - 2 && s.y <= v.y + 22);
        if (hit) { kill(hit); return false; }
        if (ufo && Math.abs(s.x - (ufo.x + 20)) < 22 && s.y < 76 && s.y > 50) {
          const bonus = [50, 100, 150, 300][Math.random() * 4 | 0] * level; score += bonus;
          burst(ufo.x + 20, 64, '#FF2E88', 30, .4); ufo = null; chip.arp([84, 88, 91, 96], .07);
          return false;
        }
        return true;
      });
      // their bullets
      const sp = .2 + level * .02;
      bullets.forEach(b => b.y += sp * dt);
      bullets = bullets.filter(b => {
        if (b.y > H) return false;
        if (hitBunker(b.x, b.y + 6, 5)) return false;
        if (!dying && Math.abs(b.x - ship.x) < 18 && b.y + 8 > ship.y && b.y < ship.y + 20) { hitShip(); return false; }
        if (shots.some(s => Math.abs(s.x - b.x) < 5 && Math.abs(s.y - b.y) < 10)) { burst(b.x, b.y, '#FFFFFF', 6, .2); shots = shots.filter(s => !(Math.abs(s.x - b.x) < 5 && Math.abs(s.y - b.y) < 10)); return false; }
        return true;
      });
      // the invaders also chew the shields they walk through
      swarm.forEach(s => { if (s.y + 20 > H - 120) hitBunker(s.x + 13, s.y + 10, 16); });
      if (ufo) { ufo.x += ufo.v * dt; if (ufo.x < -60 || ufo.x > W + 60) ufo = null; }
      parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
      parts = parts.filter(p => p.life > 0);
    };

    const txt = (t, x, y, size, color, align = 'left') => { g.font = `700 ${size}px Silkscreen, monospace`; g.textAlign = align; g.textBaseline = 'top'; g.fillStyle = color; g.fillText(t, x, y); };
    const draw = () => {
      g.save();
      if (shake > .02) g.translate((Math.random() - .5) * 10 * shake, (Math.random() - .5) * 10 * shake);
      PNL.drawBg(g, bg, W, H, clock, pulse, .6);
      g.fillStyle = 'rgba(4,3,14,.6)'; g.fillRect(0, 0, W, 48);
      txt('SCORE', 12, 8, 10, '#B4A9D8'); txt(String(score), 12, 22, 16, '#00F0FF');
      txt('LEVEL', W / 2, 8, 10, '#B4A9D8', 'center'); txt(String(level), W / 2, 22, 16, '#FF1FD1', 'center');
      txt('BEST', W - 12, 8, 10, '#B4A9D8', 'right'); txt(String(best), W - 12, 22, 16, '#00F0FF', 'right');
      for (let i = 0; i < lives - 1; i++) stamp('ship', 0, '#00F0FF', 104 + i * 30, 26, .8);
      // the ground line, breathing with the beat
      g.save(); g.strokeStyle = pulseColor; g.globalAlpha = .5 + .5 * pulse;
      PNL.halo(g, 'line', 0, H - 19, W, 2, pulseColor, 8 + 16 * pulse, (c, w) => { c.beginPath(); c.moveTo(0, .5); c.lineTo(w, .5); c.stroke(); }, .75);
      g.beginPath(); g.moveTo(0, H - 18.5); g.lineTo(W, H - 18.5); g.stroke(); g.restore();
      // shields : drawn once into their own picture, redrawn only when a shot bites them
      if (bunkerDirty) {
        const bx = bunkerCv.getContext('2d');
        bx.setTransform(2, 0, 0, 2, 0, 0); bx.clearRect(0, 0, W, 60);
        bx.shadowColor = '#00F0FF'; bx.shadowBlur = 6; bx.fillStyle = 'rgba(0,240,255,.8)';
        for (const b of bunkers) if (b.on) bx.fillRect(b.x, b.y - (H - 130), 3, 3);
        bunkerDirty = false;
      }
      g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(bunkerCv, 0, H - 130, W, 60); g.restore();
      // the swarm, lit by the beat
      for (const s of swarm) stamp(s.name, frame, s.color, s.x, s.y, 1, pulse * .6);
      if (ufo) stamp('ufo', 0, '#FF2E88', ufo.x, 56, 1, .3 + .3 * Math.sin(clock / 80));
      // shots
      g.save(); g.globalCompositeOperation = 'lighter';
      g.fillStyle = '#B8FBFF';
      for (const s of shots) { PNL.halo(g, 'box', s.x - 1.5, s.y - 10, 3, 12, '#00F0FF', 10, PNL.boxPaint); g.fillRect(s.x - 1.5, s.y - 10, 3, 12); }
      g.fillStyle = '#FF9BEB';
      for (const b of bullets) {
        const zz = (Math.floor(clock / 60) + b.x) % 2 ? 2 : -2;
        PNL.halo(g, 'box', b.x - 1.5, b.y, 3, 8, '#FF1FD1', 10, PNL.boxPaint);
        g.fillRect(b.x - 1.5 + (b.k ? zz : 0), b.y, 3, 4); g.fillRect(b.x - 1.5 - (b.k ? zz : 0), b.y + 4, 3, 4);
      }
      g.restore();
      // the ship
      if (!dying || (dying < 400 && Math.floor(clock / 80) % 2)) stamp('ship', 0, '#00F0FF', ship.x - 19, ship.y, 1, pulse * .4);
      // sparks
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const p of parts) { g.globalAlpha = Math.max(0, p.life / 800); g.fillStyle = p.color; g.fillRect(p.x, p.y, 3, 3); }
      g.restore();
      if (cleared > 0) txt('WAVE ' + level, W / 2, H / 2 - 20, 26, '#00F0FF', 'center');
      if (paused || over) {
        g.fillStyle = 'rgba(4,3,14,.8)'; g.fillRect(0, H / 2 - 44, W, 88);
        txt(over ? 'GAME OVER' : 'PAUSE', W / 2, H / 2 - 30, 24, over ? '#FF1FD1' : '#00F0FF', 'center');
        txt(over ? 'Start, A, Space or click' : 'P or Start', W / 2, H / 2 + 6, 11, '#F2EDFF', 'center');
      }
      g.restore();
    };

    // the controller : read every frame, playing or not
    const readPad = () => {
      const now = {}; padDir = 0;
      for (const p of PNL.pad.pads()) {
        const x = p.axes[0] || 0;
        if (Math.abs(x) > .25) padDir = Math.sign(x) * Math.min(1, (Math.abs(x) - .25) / .6);
        if (p.buttons[14]?.pressed) padDir = -1; if (p.buttons[15]?.pressed) padDir = 1;
        // A, B, X, Y, and R2 (the right trigger) all shoot
        if ([0, 1, 2, 3].some(i => p.buttons[i]?.pressed) || (p.buttons[7] && (p.buttons[7].pressed || p.buttons[7].value > .3))) now.a = 1;
        if (p.buttons[9]?.pressed) now.start = 1;
      }
      held.pad = !!now.a && !!padPrev;   // the press that launched the game doesn't fire
      if (padPrev) {
        if (now.a && !padPrev.a) fire();
        if (now.start && !padPrev.start) { if (over) { if (!PNL.hs.busy()) start(); } else togglePause(); }
      }
      padPrev = now;
    };
    const togglePause = () => { if (over) return; paused = !paused; paused ? chip.stop() : chip.start(); };
    const frameLoop = now => {
      const dt = Math.min(40, now - (last || now)); last = now; clock += dt;
      pulse *= Math.pow(.9, dt / 16); shake *= Math.pow(.88, dt / 16);
      if (cleared > 0) cleared -= dt;
      readPad();
      if (!over && !paused && !document.hidden) update(dt);
      draw();
      raf = requestAnimationFrame(frameLoop);
    };
    const onKey = e => {
      const down = e.type === 'keydown';
      if (e.key === 'ArrowLeft') { keyL = down; e.preventDefault(); }
      if (e.key === 'ArrowRight') { keyR = down; e.preventDefault(); }
      if (e.key === ' ' || e.key === 'ArrowUp') held.key = down;
      if (!down) return;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) fire(); }
      if (e.key === 'p' || e.key === 'P') togglePause();
      if (e.key === 'm' || e.key === 'M') { chip.setMuted(!chip.muted); showMute(); }
    };
    const onMove = e => { const r = cv.getBoundingClientRect(); ship.tx = (e.clientX - r.left) * W / r.width; };
    addEventListener('keydown', onKey); addEventListener('keyup', onKey);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerdown', e => { onMove(e); held.mouse = true; fire(); });
    const mouseUp = () => { held.mouse = false; };
    addEventListener('pointerup', mouseUp);
    body.querySelectorAll('.touch-row button').forEach(b => {
      const k = b.dataset.k;
      b.addEventListener('pointerdown', e => { e.preventDefault(); if (k === 'fire') { held.mouse = true; fire(); } else if (k === 'left') keyL = true; else keyR = true; });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, () => { if (k === 'left') keyL = false; if (k === 'right') keyR = false; if (k === 'fire') held.mouse = false; }));
    });
    start(); raf = requestAnimationFrame(frameLoop);
    PNL._swarm = () => ({ fired, invaders: swarm.length, shots: shots.length, bullets: bullets.length, ship: Math.round(ship.x), lives, score, level, bpm: Math.round(chip.bpm), over, paused });
    PNL._swarmView = () => ({ W, H, ship: ship.x, shipY: ship.y, inv: swarm.map(s => [s.x, s.y]), bullets: bullets.map(b => [b.x, b.y]), shots: shots.length, ufo: ufo ? ufo.x : null, lives, level, score, over, dying: dying > 0 });
    return () => { cancelAnimationFrame(raf); chip.stop(); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('pointerup', mouseUp); };
  }
};

// =====================================================================
// High scores online, shared by everyone (Mel, 05/12/2026). The Worker keeps them : /api/scores.
// Without the API (offline, down), the games simply keep their local best, like before.
// PNL.hs.over() : at game over, the arcade name entry if the score makes the top 10, then the board.
// While the name is typed, PNL.hs.busy() is true : the games don't restart on that press.
// =====================================================================
PNL.hs = {
  api: /(^|\.)pixelneonlab\.com$/.test(location.hostname) ? '/api/scores' : 'https://pixelneonlab.com/api/scores',
  cache: {},            // game -> top 10 (array), or false when the API didn't answer
  entering: false, guard: 0,
  ALPHA: ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_.',
  busy() { return PNL.hs.entering || performance.now() < PNL.hs.guard; },
  async call(opts = {}, query = '') {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 5000);
    try {
      const r = await fetch(PNL.hs.api + query, { ...opts, signal: ctl.signal, headers: { 'Content-Type': 'application/json' } });
      const data = await r.json().catch(() => ({}));
      return { status: r.status, data };
    } finally { clearTimeout(to); }
  },
  async load(game) {
    try {
      const { status, data } = await PNL.hs.call({}, '?game=' + game);
      PNL.hs.cache[game] = status === 200 && Array.isArray(data.top) ? data.top : false;
    } catch (e) { PNL.hs.cache[game] = false; }
    return PNL.hs.cache[game];
  },
  esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
  list(top, mark = 0) {
    if (!top.length) return '<p class="hs-empty">No scores yet. Be the first!</p>';
    return '<ol class="hs-list">' + top.map((e, i) => `<li${i + 1 === mark ? ' class="me"' : ''}><span class="r">${i + 1}</span><span class="n">${PNL.hs.esc(e.name)}</span><span class="s">${(+e.score).toLocaleString('en')}</span></li>`).join('') + '</ol>';
  },
  // the top 10 on a rules screen (or under Snake) : a slot that fills itself, and hides if the API is away
  slot: game => `<div class="hs-rules" data-game="${game}"><p class="hs-head">Top 10 online</p><p class="hs-empty">Loading…</p></div>`,
  async fill(root, game) {
    const el = root.querySelector(`.hs-rules[data-game="${game}"]`); if (!el) return;
    const top = await PNL.hs.load(game);
    if (!el.isConnected) return;
    if (!top) { el.remove(); return; }
    el.innerHTML = '<p class="hs-head">Top 10 online</p>' + PNL.hs.list(top);
  },
  hide(root) { root.querySelectorAll('.hs').forEach(el => { el._unplace && el._unplace(); el.remove(); }); PNL.hs.entering = false; PNL.hs.token = (PNL.hs.token || 0) + 1; },
  // over the canvas : same place, same size
  place(el, cv) {
    const fit = () => { el.style.left = cv.offsetLeft + 'px'; el.style.top = cv.offsetTop + 'px'; el.style.width = cv.offsetWidth + 'px'; el.style.height = cv.offsetHeight + 'px'; };
    fit(); const ro = new ResizeObserver(fit); ro.observe(cv); return () => ro.disconnect();
  },
  async over(root, cv, game, score, again) {
    PNL.hs.hide(root);
    const token = PNL.hs.token;
    let top = PNL.hs.cache[game];
    if (!Array.isArray(top)) top = await PNL.hs.load(game);
    if (!top || token !== PNL.hs.token || !cv.isConnected) return;   // no API, or a new game already started
    const makes = score > 0 && (top.length < 10 || score > top[top.length - 1].score);
    const el = document.createElement('div'); el.className = 'hs';
    root.appendChild(el);
    const unplace = el._unplace = PNL.hs.place(el, cv);
    const board = (t, mark, note = '') => {
      el.innerHTML = `<div class="hs-panel"><p class="hs-title">${mark ? 'You made it!' : 'Game over'}</p>
        <p class="hs-score">${score.toLocaleString('en')}</p><p class="hs-head">Top 10 online</p>${PNL.hs.list(t, mark)}
        ${note ? `<p class="hs-note">${note}</p>` : ''}<p class="hs-again">${again}</p></div>`;
    };
    if (!makes) { board(top, 0); return; }
    if (document.pointerLockElement) document.exitPointerLock();   // Arkaneon holds the mouse : give it back for the OK button
    PNL.hs.entering = true; el.classList.add('entry');
    const saved = (localStorage.getItem('pnl-name') || '').slice(0, 12);
    const N = 12, cells = Array.from({ length: N }, (_, i) => saved[i] || ' ');
    let cur = Math.min(saved.length, N - 1);
    el.innerHTML = `<div class="hs-panel"><p class="hs-title">New high score!</p><p class="hs-score">${score.toLocaleString('en')}</p>
      <p class="hs-head">Enter your name</p>
      <div class="hs-name">${cells.map((_, i) => `<span data-i="${i}"></span>`).join('')}</div>
      <input class="hs-input" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Your name">
      <p class="hs-help">Type it, or <b>↑↓</b> letter · <b>←→</b> move · <b>A</b> ok · <b>B</b> erase</p>
      <button class="button hs-ok" type="button">OK</button></div>`;
    const spans = [...el.querySelectorAll('.hs-name span')], input = el.querySelector('.hs-input');
    const show = () => spans.forEach((s, i) => { s.textContent = cells[i] === ' ' ? '' : cells[i]; s.classList.toggle('cur', i === cur); });
    const nameNow = () => cells.join('').trim();
    const setChar = ch => { cells[cur] = ch; if (cur < N - 1) cur++; show(); };
    const erase = () => { if (cells[cur] === ' ' && cur > 0) cur--; cells[cur] = ' '; show(); };
    const spin = d => {
      const A = PNL.hs.ALPHA, i = Math.max(0, A.indexOf(cells[cur].toUpperCase()));
      cells[cur] = A[(i + d + A.length) % A.length]; show();
    };
    const move = d => { cur = Math.max(0, Math.min(N - 1, cur + d)); show(); };
    let done = false, raf = 0;
    const finish = async () => {
      const name = nameNow();
      if (!/^[A-Za-z0-9 _.-]{1,12}$/.test(name)) { el.querySelector('.hs-name').classList.remove('shake'); void el.offsetWidth; el.querySelector('.hs-name').classList.add('shake'); return; }
      done = true; PNL.hs.entering = false; PNL.hs.guard = performance.now() + 400;
      localStorage.setItem('pnl-name', name);
      cancelAnimationFrame(raf); el.classList.remove('entry');
      el.innerHTML = '<div class="hs-panel"><p class="hs-title">Sending…</p></div>';
      let res = null;
      try { res = await PNL.hs.call({ method: 'POST', body: JSON.stringify({ game, name, score }) }); } catch (e) { }
      if (!el.isConnected) return;
      if (res && res.status === 200 && res.data.ok) {
        PNL.hs.cache[game] = res.data.top; board(res.data.top, res.data.rank <= 10 ? res.data.rank : 0);
        const slot = root.querySelector(`.hs-rules[data-game="${game}"]`);   // Snake shows the top 10 under the game too
        if (slot) slot.innerHTML = '<p class="hs-head">Top 10 online</p>' + PNL.hs.list(res.data.top, res.data.rank <= 10 ? res.data.rank : 0);
      }
      else board(top, 0, res && res.status === 429 ? 'Too fast : wait a few seconds between two scores.' : 'The score board is away. Your best stays on this computer.');
    };
    // the keyboard : caught before the game sees it, until the name is sent and the key let go
    let validKey = null;
    const onKey = e => {
      if (!el.isConnected) { removeEventListener('keydown', onKey, true); removeEventListener('keyup', onKey, true); return; }
      if (done) {
        if (e.type === 'keyup' && e.key === validKey) validKey = null;
        if (validKey || e.repeat) { e.stopImmediatePropagation(); e.preventDefault(); }
        if (!validKey) { removeEventListener('keydown', onKey, true); removeEventListener('keyup', onKey, true); }
        return;
      }
      if (e.key === 'Escape') return;           // the box may close
      e.stopImmediatePropagation();
      if (e.type !== 'keydown') return;
      if (e.target === input) return;           // the phone keyboard : handled by the input
      e.preventDefault();
      if (e.key === 'Enter') { validKey = 'Enter'; finish(); }
      else if (e.key === 'Backspace') erase();
      else if (e.key === 'Delete') { cells[cur] = ' '; show(); }
      else if (e.key === 'ArrowLeft') move(-1);
      else if (e.key === 'ArrowRight') move(1);
      else if (e.key === 'ArrowUp') spin(1);
      else if (e.key === 'ArrowDown') spin(-1);
      else if (e.key.length === 1 && /[A-Za-z0-9 _.-]/.test(e.key)) setChar(e.key);
    };
    addEventListener('keydown', onKey, true); addEventListener('keyup', onKey, true);
    // a phone : tapping the cells opens its keyboard
    el.querySelector('.hs-name').addEventListener('click', () => { input.value = nameNow(); input.focus(); });
    input.addEventListener('input', () => {
      const v = input.value.replace(/[^A-Za-z0-9 _.-]/g, '').slice(0, N); input.value = v;
      for (let i = 0; i < N; i++) cells[i] = v[i] || ' '; cur = Math.min(v.length, N - 1); show();
    });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); validKey = 'Enter'; finish(); } });
    el.querySelector('.hs-ok').addEventListener('click', finish);
    // the controller : what is already held when the box opens doesn't count ; held arrows repeat
    let prev = null; const next = {};
    const poll = now => {
      if (!el.isConnected) { PNL.hs.entering = false; unplace(); return; }
      if (done) return;
      const on = PNL.pad.state();
      if (prev) for (const k of Object.keys(on)) {
        const fresh = !prev[k], rep = ['up', 'down', 'left', 'right'].includes(k) && now >= (next[k] || Infinity);
        if (!fresh && !rep) continue;
        next[k] = now + (fresh ? 320 : 90);
        if (k === 'up') spin(1); else if (k === 'down') spin(-1); else if (k === 'left') move(-1); else if (k === 'right') move(1);
        else if (k === 'a' && fresh) finish(); else if (k === 'b' && fresh) erase();
      }
      prev = on; raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    show();
  },
};
