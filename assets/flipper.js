// Pixel Neon Lab : Neon Flipper (name to choose with Mel), the little pinball Bilou asked for (Mel & Ada, 10/12/2026).
// It sits on the crate in the corner of the lab. Built on the shared pieces of games.js : the chiptune machine,
// the kept halos, the sharp canvas, the score board. Loaded after games.js.
window.PNL = window.PNL || {};

// =====================================================================
// The music of a pinball : a band that never stops, and the ball that plays on top of it.
// Every bumper sings a note of the chord, the notes climb while the ball keeps bouncing,
// and when a ball is lost the bonus is counted in beeps : bip bip bip bip (Mel, 10/12/2026).
// One song per level ; a level is the four lights N E O N.
// =====================================================================
PNL.playlists.flipper = ['boogie', 'tilt', 'extraball'];

// ---------- Flipper 1 : "Silver Ball Boogie" (E, a twelve-bar blues, 138 BPM, swung). A walking boogie bass and a riff that follows the chords ----------
PNL.songs.boogie = {
  name: 'Silver Ball Boogie', bpm: 138, bars: 12,
  prog: [0, 0, 0, 0, 1, 1, 0, 0, 2, 1, 0, 2],                       // E E E E / A A E E / B A E B
  root: [40, 45, 47],
  tri: [[64, 68, 71], [61, 64, 69], [59, 63, 66]],
  get chords() { return this.prog.map(c => this.tri[c]); },
  riff: [[0, 76, 2], [3, 79, 1], [4, 81, 2], [6, 82, 1], [7, 83, 3], [12, 79, 2], [14, 76, 2]],
  fill: [[0, 83, 2], [2, 82, 1], [3, 81, 2], [6, 79, 2], [8, 76, 4], [12, 74, 2], [14, 76, 2]],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16) % 12, s = step % 16, c = this.prog[bar], sd = chip.stepDur;
    const sw = s % 4 === 2 ? sd * .66 : 0;                            // the off-beats come late : it swings
    // the boogie : root, third, fifth, sixth, seventh, and back down
    if (s % 2 === 0) chip.tone('triangle', this.root[c] + [0, 4, 7, 9, 10, 9, 7, 4][s >> 1], t + sw, sd * 1.5, .3);
    if (s === 0 || s === 8) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    if (s % 2 === 0) chip.hit(t + sw, 7000, s % 4 ? .035 : .05, .035);
    // the riff moves with the chord, and the last bar of each line answers it
    const line = bar % 4 === 3 ? this.fill : this.riff, up = this.root[c] - 40;
    for (const [st, m, len] of line) if (st === s) chip.tone('square', m + up, t + (st % 4 === 2 ? sd * .66 : 0), len * sd * .85, .055);
    if (chip.level >= 2 && s % 4 === 2) for (const m of this.tri[c]) chip.tone('square', m, t + sw, sd * .8, .014);
  },
};

// ---------- Flipper 2 : "Tilt Warning" (A minor, Am G F E, 150 BPM). Surf : a melody shaken in sixteenths, a snare that stumbles on purpose ----------
PNL.songs.tilt = {
  name: 'Tilt Warning', bpm: 150, bars: 8,
  roots: [45, 43, 41, 40],
  chords: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]],
  tune: [[81, 84, 83, 81], [79, 83, 81, 79], [77, 81, 79, 77], [76, 80, 83, 80]],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur, second = bar >= 4;
    if (s % 2 === 0) chip.tone('triangle', this.roots[c] + (s % 4 ? 12 : 0), t, sd * 1.7, .3);
    if (s === 0 || s === 8 || s === 10) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 6 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    if (s % 2 === 0) chip.hat(t);
    // the tremolo : every sixteenth is the same note, picked fast ; the second time an octave lower answers
    const m = this.tune[c][s >> 2];
    chip.tone('square', m - (second ? 12 : 0), t, sd * .7, s % 4 === 0 ? .05 : .034, .2);
    if (second || chip.level >= 3) if (s % 4 === 0) chip.tone('sawtooth', this.chords[c][(s >> 2) % 3] + 12, t, sd * 3, .016, .3);
  },
};

// ---------- Flipper 3 : "Extra Ball" (D major, D A Bm G, 144 BPM). The good news song : four on the floor, a tune that goes up ----------
PNL.songs.extraball = {
  name: 'Extra Ball', bpm: 144, bars: 8,
  roots: [38, 45, 47, 43],
  chords: [[62, 66, 69], [61, 64, 69], [59, 62, 66], [59, 62, 67]],
  lead: [
    [[0, 74, 2], [2, 78, 2], [4, 81, 4], [8, 78, 2], [10, 81, 2], [12, 86, 4]],
    [[0, 76, 2], [2, 81, 2], [4, 85, 4], [8, 81, 2], [10, 85, 2], [12, 88, 4]],
    [[0, 78, 2], [2, 83, 2], [4, 86, 4], [8, 83, 2], [10, 81, 2], [12, 78, 4]],
    [[0, 79, 2], [2, 83, 2], [4, 86, 3], [7, 83, 1], [8, 81, 2], [10, 79, 2], [12, 81, 4]],
  ],
  chordNow: PNL.chordNow,
  play(chip, step, t) {
    const bar = Math.floor(step / 16), s = step % 16, c = bar % 4, sd = chip.stepDur, second = bar >= 4;
    if (s % 2 === 0) chip.tone('triangle', this.roots[c] + (s % 4 ? 12 : 0), t, sd * 1.7, .3);
    if (s % 4 === 0) { chip.kick(t); chip.beat(t, 'kick'); }
    if (s === 4 || s === 12) { chip.snare(t); chip.beat(t, 'snare'); }
    if (s % 2 === 1) chip.hat(t);
    PNL.leadOf(this, c, s, (m, len) => { chip.tone('square', m - 12, t, len * sd * .92, .055); if (second) chip.tone('square', m, t, len * sd * .92, .03); });
    if (second || chip.level >= 3) chip.tone('square', this.chords[c][s % 3] + 12, t, sd * .7, .018);
  },
};

// =====================================================================
// The table. Everything is measured in the same units as the picture : 480 by 560.
// The ball is pulled down the table, bounces on walls, is thrown by the bumpers and the
// slingshots, and the two flippers push it with the speed they really have where they touch it.
// =====================================================================
PNL.flipper = body => {
  body.innerHTML = `
    <div class="howto">
      <p class="howto-title">How to play</p>
      <ol>
        <li>Three balls. Keep them on the table with the two flippers, and make them bounce.</li>
        <li>Left flipper : <b>←</b>, the left <b>Shift</b> or the letter under your left hand. Right flipper : <b>→</b> or the right <b>Shift</b>. <b>Space</b> or <b>↓</b> : hold to pull the plunger, let go to shoot. <b>P</b> pause, <b>M</b> music.</li>
        <li>With a controller : <b>LB</b> or the d-pad left, <b>RB</b> or <b>B</b>, and <b>A</b> to shoot. On a phone : touch the left or the right side.</li>
        <li>Light the four letters <b>N E O N</b> on the walls : next level, everything is worth more, and the band changes its song.</li>
        <li>Roll over the three lights at the top to save your ball for a while.</li>
        <li>Every bumper plays a note, and a lost ball counts its bonus out loud. 🎶</li>
      </ol>
      <label class="hard"><input type="checkbox" class="music"${localStorage.getItem('pnl-music-off') === '1' ? '' : ' checked'}> Music</label>
      <button class="button start" type="button">Start</button>
      <p class="pad-hint">or press Start or A on your controller</p>
      ${PNL.hs.slot('flipper')}
    </div>`;
  PNL.hs.fill(body, 'flipper');
  let stop = () => {};
  const stopWait = PNL.padStart(body);
  body.querySelector('.start').onclick = () => { stopWait(); stop = game(body.querySelector('.music').checked); };
  return () => { stopWait(); stop(); };

  function game(withMusic) {
    body.innerHTML = `
      <div class="score"><span>Score <b class="s">0</b></span><span>Ball <b class="n">1 / 3</b></span><span>Best <b class="b">0</b></span></div>
      <canvas class="ark-canvas flip-canvas" aria-label="Neon Flipper"></canvas>
      <p class="hint">Keyboard, controller or touch. <b class="mute-hint"></b></p>`;
    const cv = body.querySelector('canvas'), W = 480, H = 640, g = PNL.hidpi(cv, W, H);
    const hud = { s: body.querySelector('.score .s'), n: body.querySelector('.score .n'), b: body.querySelector('.score .b'), last: '' };
    const chip = new PNL.Chip(PNL.track('flipper', 0));
    chip.setMuted(!withMusic);
    const muteHint = body.querySelector('.mute-hint');
    const showMute = () => { muteHint.textContent = chip.muted ? 'Music off (M)' : '♪ ' + chip.song.name + ' (M)'; };
    showMute();

    // The table's picture : painted by Tripo over a sketch of this very table (POUR ADA/Outils/croquis-flipper.py),
    // so the art and the physics agree. It covers x 0..480 and y -40..600. The light one comes first, the 4K one
    // when the canvas grows past it. Without a picture, the table is drawn in lines of light.
    const art = new Image(), artBig = new Image(); let artOk = null;
    art.onload = () => { artOk = artOk || art; statW = 0; }; art.src = 'assets/img/games/flipper-bg.jpg';
    artBig.onload = () => { artOk = artBig; statW = 0; };

    // ---------- the shape of the table ----------
    // Every number below was read on Tripo's picture (a grid every 20 units laid over it), so the ball bounces where the eye sees a wall.
    const R = 6.5, GRAV = 1100, LX = 29, OUT = 451, DIV = 429.5, RX = 424, LANEX = (435 + OUT) / 2, FLOOR = 600, MID = 239;
    const walls = [];
    const seg = (x1, y1, x2, y2, o = {}) => { const w = { x1, y1, x2, y2, hit: 0, th: 0, ...o }; walls.push(w); return w; };
    // the top : half an ellipse from the left wall over to the outer right wall
    { const cx = (LX + OUT) / 2, rx = (OUT - LX) / 2, cy = 179, ry = 157; let px = LX, py = cy;
      for (let i = 1; i <= 30; i++) { const a = Math.PI * (1 - i / 30), x = cx + rx * Math.cos(a), y = cy - ry * Math.sin(a); seg(px, py, x, y); px = x; py = y; } }
    seg(LX, 179, LX, 438); seg(LX, 438, 159, 549);                    // left wall, then the slope down to the left flipper
    seg(OUT, 179, OUT, 622);                                          // the outer right wall
    seg(DIV, 186, DIV, 616, { th: 5.5 });                             // the tube between the table and the plunger lane
    seg(RX, 454, 311, 551);                                           // the slope down to the right flipper
    seg(DIV, FLOOR, OUT, FLOOR);                                      // the plunger
    const gateWall = seg(DIV, 186, DIV, 106, { gate: 1 });            // closes the lane once the ball is out
    // slingshots : two triangles, their long side kicks
    const sling = (ax, ay, bx, by, cx, cy) => { seg(ax, ay, bx, by, { deco: 1 }); seg(bx, by, cx, cy, { deco: 1 }); return seg(cx, cy, ax, ay, { kick: 400, deco: 1 }); };
    const slings = [{ p: [59, 370, 59, 444, 125, 480] }, { p: [400, 370, 402, 444, 341, 479] }];
    for (const s of slings) s.w = sling(...s.p);
    // the four letters : short pieces of wall that light up
    const targets = [['N', 41, 228, 262], ['E', 41, 273, 307], ['O', 411, 238, 270], ['N', 411, 281, 315]].map(([ch, x, y, y2], i) => ({ ch, x, y, y2, lit: 0, w: seg(x, y, x, y2, { tg: i, deco: 1 }) }));
    const bumpers = [{ x: 151, y: 184 }, { x: 328, y: 184 }, { x: 239, y: 267.5 }].map(b => ({ ...b, r: 29, hit: 0 }));
    const rolls = [{ x: 167, y: 52.5 }, { x: 238.5, y: 38.5 }, { x: 309, y: 52.5 }].map(r => ({ ...r, lit: 0 }));
    const flips = [
      { px: 163, py: 554, len: 56, rest: .52, up: -.52, a: .52, w: 0, on: 0 },
      { px: 307, py: 554, len: 56, rest: Math.PI - .52, up: Math.PI + .52, a: Math.PI - .52, w: 0, on: 0 },
    ];

    // ---------- the game ----------
    let b, score, balls, level, mult, over = false, paused = false, raf = 0, last = 0, clock = 0;
    let gate = false, charge = 0, charging = false, save = 0, hits = 0, combo = 0, comboT = 0, idle = 0, banner = null, pulse = 0, pulseColor = '#48E5FF', shake = 0;
    let best = +localStorage.getItem('pnl-flipper-best') || 0, tally = 0;
    chip.onBeat = kind => { pulse = kind === 'kick' ? 1 : .7; pulseColor = kind === 'kick' ? '#48E5FF' : '#FF5FB8'; };
    const mood = () => PNL.arkMoods[(level - 1) % PNL.arkMoods.length].stops;
    const say = (text, color = '#48E5FF') => { banner = { text, color, t: 1500 }; };
    const newBall = () => { b = { x: LANEX, y: FLOOR - R, vx: 0, vy: 0, lane: true, trail: [] }; gate = false; charge = 0; charging = false; hits = 0; combo = 0; idle = 0; };
    const reset = () => {
      score = 0; balls = 3; level = 1; mult = 1; over = false; paused = false; save = 0; banner = null; tally = 0;
      targets.forEach(t => { t.lit = 0; }); rolls.forEach(r => { r.lit = 0; });
      chip.level = 1; chip.setSong(PNL.track('flipper', 0)); showMute(); chip.start();
      PNL.hs.hide(body); newBall(); statW = 0; say('BALL 1');
    };
    const note = (i, oct = 0, vol = .08) => { const ch = chip.song.chordNow(chip); chip.tone('square', ch[i % 3] + 12 + 12 * oct, chip.a.currentTime + .005, .12, vol); };
    const add = n => { score += n * mult; };

    const gameOver = () => {
      over = true; chip.stop();
      if (score > best) { best = score; localStorage.setItem('pnl-flipper-best', best); }
      PNL.glitch && PNL.glitch(cv);
      PNL.hs.over(body, cv, 'flipper', score, 'Enter, A or Start to play again');
    };
    const drain = () => {
      const t = chip.a.currentTime;
      if (save > 0) { say('BALL SAVED', '#FF5FB8'); chip.arp([76, 79, 83, 88], .07); newBall(); return; }
      chip.tone('triangle', 52, t, .5, .2, .4); chip.tone('triangle', 45, t + .2, .8, .2, .4);
      // the bonus, counted out loud like the old machines : one beep for every few bumpers
      const n = Math.min(16, Math.ceil(hits / 2)), bonus = hits * 50;
      for (let i = 0; i < n; i++) chip.tone('square', 72 + i, t + .9 + i * .07, .05, .07);
      if (bonus) { add(bonus); tally = 1; say('BONUS ' + bonus * mult, '#FFE600'); }
      balls--; shake = 1;
      if (balls <= 0) { setTimeout(() => { if (!over) gameOver(); }, bonus ? 1400 : 500); b = null; return; }
      newBall(); if (!bonus) say('BALL ' + (4 - balls));
    };
    const levelUp = () => {
      level++; mult = level; chip.level = level; add(5000);
      const ch = chip.song.chordNow(chip); chip.arp([ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24, ch[1] + 24, ch[2] + 24], .09);
      if (chip.setSong(PNL.track('flipper', level - 1))) showMute();
      chip.bpm = Math.min(176, chip.song.bpm + (level - 1) * 3);
      save = Math.max(save, 8000); statW = 0; say('N E O N  !  x' + mult, '#FF5FB8');
      setTimeout(() => targets.forEach(t => { t.lit = 0; }), 900);
    };

    // one bounce : the ball against a piece of wall (or a flipper, which gives it its own speed)
    const bounce = (x1, y1, x2, y2, rad, e, f) => {
      const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy)));
      const cx = x1 + dx * t, cy = y1 + dy * t, nx = b.x - cx, ny = b.y - cy, d = Math.hypot(nx, ny);
      if (d >= rad || d === 0) return null;
      const ux = nx / d, uy = ny / d; b.x = cx + ux * rad; b.y = cy + uy * rad;
      const sx = f ? -f.w * (cy - f.py) : 0, sy = f ? f.w * (cx - f.px) : 0;
      const vn = (b.vx - sx) * ux + (b.vy - sy) * uy;
      if (vn < 0) { b.vx -= (1 + e) * vn * ux; b.vy -= (1 + e) * vn * uy; }
      return { ux, uy, vn };
    };
    const step = h => {
      for (const f of flips) {
        const d = (f.on ? f.up : f.rest) - f.a, m = Math.sign(d) * Math.min(Math.abs(d), (f.on ? 26 : 15) * h);
        f.a += m; f.w = m / h;
      }
      if (!b) return;
      if (b.lane && b.y >= FLOOR - R - .5 && Math.abs(b.vy) < 40) { b.x = LANEX; b.y = FLOOR - R; b.vy = 0; b.vx = 0; return; }   // waiting on the plunger
      b.vy += GRAV * h; b.x += b.vx * h; b.y += b.vy * h;
      for (const w of walls) {
        if (w.gate && !gate) continue;
        const c = bounce(w.x1, w.y1, w.x2, w.y2, R + w.th, w.kick ? .6 : .5);
        if (!c) continue;
        if (w.kick && c.vn < -90) { b.vx += c.ux * w.kick; b.vy += c.uy * w.kick; w.hit = 1; add(10); chip.hit(chip.a.currentTime, 3200, .09, .05); note(0, 0, .05); }
        if (w.tg !== undefined && c.vn < -60) {
          const t = targets[w.tg]; w.hit = 1;
          if (!t.lit) { t.lit = 1; add(500); chip.tone('sine', chip.song.chordNow(chip)[2] + 24, chip.a.currentTime, .5, .12, .5); if (targets.every(x => x.lit)) levelUp(); }
          else { add(50); chip.hit(chip.a.currentTime, 4000, .05, .04); }
        }
      }
      for (const f of flips) bounce(f.px, f.py, f.px + Math.cos(f.a) * f.len, f.py + Math.sin(f.a) * f.len, R + 5.5, .3, f);
      for (const p of bumpers) {
        const nx = b.x - p.x, ny = b.y - p.y, d = Math.hypot(nx, ny);
        if (d >= p.r + R || d === 0) continue;
        const ux = nx / d, uy = ny / d, sp = Math.max(560, Math.hypot(b.vx, b.vy) * .9);
        b.x = p.x + ux * (p.r + R); b.y = p.y + uy * (p.r + R); b.vx = ux * sp; b.vy = uy * sp;
        p.hit = 1; hits++; combo = comboT > 0 ? combo + 1 : 0; comboT = 1500; add(100); shake = Math.max(shake, .25);
        note(combo, Math.min(2, Math.floor(combo / 3))); chip.hit(chip.a.currentTime, 2400, .1, .06);
      }
      const sp = Math.hypot(b.vx, b.vy); if (sp > 1650) { b.vx *= 1650 / sp; b.vy *= 1650 / sp; }
      if (b.lane && b.x < RX - 10) { b.lane = false; gate = true; save = Math.max(save, 9000); }   // out of the lane : the gate closes, the ball is safe for a while
      for (const r of rolls) if (!r.lit && Math.hypot(b.x - r.x, b.y - r.y) < 13) {
        r.lit = 1; add(200); chip.tone('triangle', 84 + rolls.indexOf(r) * 4, chip.a.currentTime, .2, .1, .4);
        if (rolls.every(x => x.lit)) { add(3000); save = Math.max(save, 12000); say('BALL SAVE ON', '#FF5FB8'); chip.arp([84, 88, 91, 96], .07); setTimeout(() => rolls.forEach(x => { x.lit = 0; }), 800); }
      }
      if (b.y > H + 24) drain();
    };
    const shoot = () => {
      if (!b || !b.lane || b.y < FLOOR - R - 1) return;
      b.vy = -(1100 + 480 * charge); b.y -= 1; charge = 0;
      const t = chip.a.currentTime; [60, 67, 72, 79].forEach((m, i) => chip.tone('square', m, t + i * .03, .08, .06));
    };

    // ---------- input ----------
    const flip = (i, on) => { if (on && !flips[i].on && !over && !paused) chip.hit(chip.a.currentTime, 500, .1, .04); flips[i].on = on ? 1 : 0; };
    const again = () => { if (over && !PNL.hs.busy()) reset(); };
    const pull = on => { if (over) { if (on) again(); return; } if (on) charging = true; else if (charging) { charging = false; shoot(); } };
    const LEFT = { ArrowLeft: 1, ShiftLeft: 1, KeyA: 1, KeyQ: 1, KeyZ: 1, KeyW: 1 }, RIGHT = { ArrowRight: 1, ShiftRight: 1, KeyD: 1, KeyE: 1, Slash: 1 };
    const PULL = { Space: 1, ArrowDown: 1, KeyS: 1, Enter: 1, NumpadEnter: 1 };
    const onKey = e => {
      const down = e.type === 'keydown', code = e.code || (e.key === ' ' ? 'Space' : e.key);
      if (down && (e.key === 'm' || e.key === 'M')) { chip.setMuted(!chip.muted); showMute(); return; }
      if (down && !e.repeat && code === 'KeyP' && !over) { paused = !paused; paused ? chip.stop() : chip.start(); return; }
      if (LEFT[code]) { e.preventDefault(); if (!e.repeat) flip(0, down); }
      else if (RIGHT[code]) { e.preventDefault(); if (!e.repeat) flip(1, down); }
      else if (PULL[code]) { e.preventDefault(); if (!e.repeat) pull(down); }
    };
    addEventListener('keydown', onKey); addEventListener('keyup', onKey);
    let padPrev = null;
    const pollPad = () => {
      const st = PNL.pad.state({ stickUp: false });
      const now = { l: !!(st.lb || st.left || st.x), r: !!(st.rb || st.right || st.b), a: !!(st.a || st.down), start: !!st.start };
      if (padPrev) {
        if (now.l !== padPrev.l) flip(0, now.l);
        if (now.r !== padPrev.r) flip(1, now.r);
        if (now.a !== padPrev.a) pull(now.a);
        if (now.start && !padPrev.start) { if (over) again(); else { paused = !paused; paused ? chip.stop() : chip.start(); } }
      }
      padPrev = now;
    };
    // touch and mouse : the left half is the left flipper, the right half the right one ; with the ball on the plunger, any touch pulls it
    const touches = new Map();
    const onPointer = e => {
      const r = cv.getBoundingClientRect(), down = e.type === 'pointerdown';
      if (down) {
        e.preventDefault();
        const what = over ? 'a' : b && b.lane && b.vy === 0 ? 'a' : (e.clientX - r.left) < r.width / 2 ? 'l' : 'r';
        touches.set(e.pointerId, what); what === 'a' ? pull(true) : flip(what === 'l' ? 0 : 1, true);
      } else if (touches.has(e.pointerId)) {
        const what = touches.get(e.pointerId); touches.delete(e.pointerId);
        what === 'a' ? pull(false) : flip(what === 'l' ? 0 : 1, false);
      }
    };
    cv.addEventListener('pointerdown', onPointer); addEventListener('pointerup', onPointer); addEventListener('pointercancel', onPointer);

    // ---------- drawing ----------
    // what never moves is painted once, with real glows, and kept ; it is painted again when the canvas changes size or the level changes its colours
    let stat = null, statW = 0;
    const ART_DIM = .18;   // how much the picture is darkened under the game pieces
    const paintStatic = () => {
      stat = stat || document.createElement('canvas'); stat.width = cv.width; stat.height = cv.height; statW = cv.width;
      const c = stat.getContext('2d'), r = cv.width / W, m = mood(); c.setTransform(r, 0, 0, r, 0, 0);
      if (artOk === art && cv.height * 640 / 560 > art.naturalHeight && !artBig.src) artBig.src = 'assets/img/games/flipper-bg-4k.jpg';
      if (artOk) {
        c.fillStyle = '#07051a'; c.fillRect(0, 0, W, H);
        c.drawImage(artOk, 0, 0, W, H);
        c.fillStyle = `rgba(4,3,14,${ART_DIM})`; c.fillRect(0, 0, W, H);
        return;
      }
      const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0d0730'); sky.addColorStop(.55, '#07051a'); sky.addColorStop(1, '#12062a');
      c.fillStyle = sky; c.fillRect(0, 0, W, H);
      // a floor of light running away to the top of the table
      c.save(); c.beginPath(); c.rect(LX, 20, OUT - LX, H - 20); c.clip(); c.lineWidth = 1;
      for (let i = -14; i <= 14; i++) { c.strokeStyle = PNL.rgba(m[0], .1); c.beginPath(); c.moveTo(MID + i * 9, 150); c.lineTo(MID + i * 46, H); c.stroke(); }
      for (let i = 0; i < 14; i++) { const y = 150 + Math.pow(i / 13, 2.1) * (H - 150); c.strokeStyle = PNL.rgba(m[1], .05 + i * .008); c.beginPath(); c.moveTo(LX, y); c.lineTo(OUT, y); c.stroke(); }
      for (let i = 0; i < 46; i++) { const x = LX + ((i * 97) % (OUT - LX)), y = 60 + ((i * 53) % 150); c.fillStyle = PNL.rgba(i % 3 ? '#F2EDFF' : m[2], .25 + (i % 4) * .15); c.fillRect(x, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2); }
      c.restore();
      // the walls : a tube of light with a white heart
      const tube = (list, color, wide) => {
        c.lineCap = 'round'; c.lineJoin = 'round';
        for (const [blur, lw, col] of [[14 * r, wide, color], [0, 1.1, '#F4FDFF']]) {
          c.shadowColor = color; c.shadowBlur = blur; c.strokeStyle = col; c.lineWidth = lw;
          c.beginPath(); for (const w of list) { c.moveTo(w.x1, w.y1); c.lineTo(w.x2, w.y2); } c.stroke();
        }
        c.shadowBlur = 0;
      };
      tube(walls.filter(w => !w.deco && !w.gate), m[0], 3);
    };
    const txt = (t, x, y, size, color, align = 'left') => { g.font = `700 ${size}px Silkscreen, monospace`; g.textAlign = align; g.textBaseline = 'top'; g.fillStyle = color; g.fillText(t, x, y); };
    const ringPaint = (c, w) => { c.lineWidth = 3; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 2, 0, 7); c.stroke(); };
    const barPaint = (c, w, h) => { c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(w / 2, 2); c.lineTo(w / 2, h - 2); c.stroke(); };
    const batPaint = (c, w, h) => { c.lineWidth = h - 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(h / 2, h / 2); c.lineTo(w - h / 2, h / 2); c.stroke(); };
    const dotPaint = (c, w) => { c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fill(); };
    const draw = () => {
      if (statW !== cv.width) paintStatic();
      const m = mood();
      g.save();
      if (shake > .02) g.translate((Math.random() - .5) * 6 * shake, (Math.random() - .5) * 6 * shake);
      g.drawImage(stat, 0, 0, W, H);
      // the gate, when it is closed
      if (gate) { g.strokeStyle = PNL.rgba(m[0], .55); g.lineWidth = 2; g.beginPath(); g.moveTo(gateWall.x1, gateWall.y1); g.lineTo(gateWall.x2, gateWall.y2); g.stroke(); }
      // the three lights at the top
      rolls.forEach((r, i) => {
        const col = PNL.gradAt(m, i / 3 - clock / 7000);
        if (artOk) {   // the picture has the three lights : asleep under a shadow, or burning
          if (!r.lit) { g.fillStyle = 'rgba(4,3,14,.6)'; g.beginPath(); g.arc(r.x, r.y, 11, 0, 7); g.fill(); }
          else { g.save(); g.globalCompositeOperation = 'lighter'; PNL.halo(g, 'dot', r.x - 9, r.y - 9, 18, 18, 'rgb(255,24,216)', 14 + 10 * pulse, dotPaint); g.restore(); }
          return;
        }
        if (r.lit) PNL.halo(g, 'dot', r.x - 6, r.y - 6, 12, 12, PNL.near(col), 12 + 8 * pulse, dotPaint);
        g.fillStyle = r.lit ? col : PNL.rgba(col, .22); g.beginPath(); g.arc(r.x, r.y, r.lit ? 5 : 4, 0, 7); g.fill();
      });
      // slingshots
      for (const s of slings) {
        const [ax, ay, bx, by, cx, cy] = s.p, col = PNL.gradAt(m, .5 - clock / 7000);
        if (artOk) {   // painted already : only the flash of a kick is added
          if (s.w.hit > .03) {
            g.save(); g.globalCompositeOperation = 'lighter';
            g.fillStyle = `rgba(255,95,184,${.45 * s.w.hit})`; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.closePath(); g.fill();
            g.strokeStyle = `rgba(255,255,255,${s.w.hit})`; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(ax, ay); g.stroke();
            g.restore();
          }
          continue;
        }
        g.fillStyle = PNL.rgba(col, .1 + .35 * s.w.hit); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.closePath(); g.fill();
        g.lineJoin = 'round'; g.strokeStyle = PNL.rgba(col, .55); g.lineWidth = 1.5; g.stroke();
        g.strokeStyle = s.w.hit > .1 ? '#fff' : '#FF5FB8'; g.lineWidth = 2.5 + 2 * s.w.hit; g.beginPath(); g.moveTo(cx, cy); g.lineTo(ax, ay); g.stroke();
      }
      // the letters
      for (const t of targets) {
        const col = t.lit ? '#FF1FD1' : '#4a3f7a', left = t.x < MID, lx = left ? t.x + 15 : t.x - 15, hh = t.y2 - t.y;
        if (artOk) {   // the picture has the four bars : dimmed while they wait, pink once they are won
          const bx = left ? t.x - 13 : t.x - 1;
          if (!t.lit) { g.fillStyle = 'rgba(4,3,14,.5)'; g.fillRect(bx, t.y - 2, 14, hh + 4); }
          else {
            g.save(); g.globalCompositeOperation = 'lighter';
            PNL.halo(g, 'bar', bx + 3, t.y, 8, hh, 'rgb(255,24,216)', 12 + 10 * pulse + 14 * t.w.hit, barPaint);
            g.fillStyle = 'rgba(255,31,209,.75)'; g.fillRect(bx + 2, t.y + 1, 10, hh - 2); g.restore();
          }
          if (t.w.hit > .05) { g.fillStyle = `rgba(255,255,255,${t.w.hit})`; g.fillRect(bx + 2, t.y + 1, 10, hh - 2); }
          txt(t.ch, lx, t.y + hh / 2 - 7, 14, t.lit ? '#FF8FE8' : 'rgba(242,237,255,.45)', 'center');
          continue;
        }
        if (t.lit) PNL.halo(g, 'bar', t.x - 4, t.y, 8, hh, 'rgb(255,24,216)', 10 + 10 * pulse + 14 * t.w.hit, barPaint);
        g.strokeStyle = t.w.hit > .1 ? '#fff' : col; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(t.x, t.y + 2); g.lineTo(t.x, t.y2 - 2); g.stroke();
        txt(t.ch, lx, t.y + hh / 2 - 6, 12, t.lit ? '#FF8FE8' : '#5d5585', 'center');
      }
      // bumpers : a ring that jumps when it is hit
      bumpers.forEach((p, i) => {
        const col = PNL.gradAt(m, i / 3 + .15 - clock / 7000), rr = p.r + 3 * p.hit;
        if (artOk) {   // chrome bumpers are in the picture : they breathe with the beat and flash white when the ball hits them
          g.save(); g.globalCompositeOperation = 'lighter';
          g.globalAlpha = Math.min(1, .35 * pulse + p.hit);
          if (g.globalAlpha > .03) PNL.halo(g, 'ring', p.x - rr, p.y - rr, rr * 2, rr * 2, 'rgb(255,24,216)', 12 + 8 * pulse + 26 * p.hit, ringPaint);
          g.globalAlpha = 1;
          if (p.hit > .03) { g.fillStyle = `rgba(255,255,255,${.6 * p.hit})`; g.beginPath(); g.arc(p.x, p.y, rr, 0, 7); g.fill(); }
          g.restore(); return;
        }
        g.fillStyle = PNL.rgba(col, .12 + .5 * p.hit); g.beginPath(); g.arc(p.x, p.y, rr, 0, 7); g.fill();
        g.save(); g.globalCompositeOperation = 'lighter';
        PNL.halo(g, 'ring', p.x - rr, p.y - rr, rr * 2, rr * 2, PNL.near(col), 12 + 10 * pulse + 22 * p.hit, ringPaint);
        g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, rr - 2, 0, 7); g.stroke();
        g.strokeStyle = PNL.shade(col, .6); g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, rr - 2, 0, 7); g.stroke();
        g.strokeStyle = PNL.rgba(col, .7); g.lineWidth = 1.5; g.beginPath(); g.arc(p.x, p.y, rr * .5, 0, 7); g.stroke();
        g.restore();
        g.fillStyle = p.hit > .1 ? '#fff' : PNL.shade(col, .5); g.beginPath(); g.arc(p.x, p.y, 3, 0, 7); g.fill();
      });
      // the plunger
      { const x = LANEX, top = FLOOR + 4 + charge * 9;
        if (!artOk) {
          g.strokeStyle = '#B58CFF'; g.lineWidth = 2; g.beginPath();
          for (let i = 0; i < 5; i++) { g.moveTo(x - 6, top + i * 3 - charge * i * 1.4); g.lineTo(x + 6, top + i * 3 + 1.5 - charge * i * 1.4); } g.stroke();
        }
        // the pull : a line of light that climbs the lane while the button is held
        if (b && b.lane && b.vy === 0) { g.fillStyle = 'rgba(181,140,255,.22)'; g.fillRect(x - 2, 460, 4, 120); g.fillStyle = charge > .85 ? '#FF5FB8' : '#48E5FF'; g.fillRect(x - 2, 580 - charge * 120, 4, charge * 120); } }
      // flippers
      for (const f of flips) {
        g.save(); g.translate(f.px, f.py); g.rotate(f.a);
        g.globalCompositeOperation = 'lighter';
        PNL.halo(g, 'bat', -6, -6, f.len + 12, 12, 'rgb(255,24,216)', 12 + 8 * f.on + 6 * pulse, batPaint);
        g.lineCap = 'round'; g.strokeStyle = '#FF1FD1'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 0); g.lineTo(f.len, 0); g.stroke();
        g.strokeStyle = '#FFD6F6'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(f.len, 0); g.stroke();
        g.restore();
        g.fillStyle = '#F4FDFF'; g.beginPath(); g.arc(f.px, f.py, 2.5, 0, 7); g.fill();
      }
      // the ball, and the short tail of light behind it
      if (b) {
        b.trail.forEach((p, i) => { g.fillStyle = `rgba(160,235,255,${(i + 1) / b.trail.length * .22})`; g.beginPath(); g.arc(p[0], p[1], R * (.4 + .5 * i / b.trail.length), 0, 7); g.fill(); });
        PNL.halo(g, 'dot', b.x - R, b.y - R, R * 2, R * 2, '#fff', 14, dotPaint);
        g.fillStyle = '#F2FBFF'; g.beginPath(); g.arc(b.x, b.y, R, 0, 7); g.fill();
        g.fillStyle = '#9fdcff'; g.beginPath(); g.arc(b.x + 2, b.y + 2, R * .55, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x - 2, b.y - 2.5, 2, 0, 7); g.fill();
      }
      g.restore();
      // the numbers live above the table, so the picture keeps the whole canvas ; they are written only when they change
      const line = score + '|' + balls + '|' + best + '|' + over;
      if (line !== hud.last) { hud.last = line; hud.s.textContent = score; hud.n.textContent = over ? '-' : Math.min(3, 4 - balls) + ' / 3'; hud.b.textContent = Math.max(best, score); }
      txt('x' + mult, 12, 596, 16, '#FFE600'); txt('LEVEL ' + level, 12, 616, 10, '#B4A9D8');
      if (save > 0 && Math.floor(clock / 250) % 2) txt('SAVE', 235, 606, 11, '#FF5FB8', 'center');
      const label = (t, y, size, color) => { g.font = `700 ${size}px Silkscreen, monospace`; const w2 = g.measureText(t).width / 2 + 10; g.fillStyle = 'rgba(8,6,24,.72)'; g.fillRect(MID - w2, y - 5, w2 * 2, size + 12); txt(t, MID, y, size, color, 'center'); };
      if (b && b.lane && b.vy === 0 && !over && !paused && Math.floor(clock / 400) % 2) label('HOLD SPACE OR A, LET GO', 404, 11, '#F2EDFF');
      if (banner && banner.t > 0) { g.save(); g.globalAlpha = Math.min(1, banner.t / 400); label(banner.text, 336, 18, banner.color); g.restore(); }
      if (paused || over) {
        g.fillStyle = 'rgba(11,8,32,.82)'; g.fillRect(60, 290, 360, 84);
        txt(over ? 'GAME OVER' : 'PAUSE', MID, 304, 22, over ? '#FF5FB8' : '#48E5FF', 'center');
        txt(over ? 'Enter, A or Start' : 'P or Start', MID, 338, 11, '#F2EDFF', 'center');
      }
    };

    const loop = now => {
      const dt = Math.min(50, now - (last || now)); last = now; clock += dt;
      pollPad();
      const fade = Math.pow(.9, dt / 16);
      pulse *= fade; shake *= Math.pow(.85, dt / 16);
      for (const w of walls) if (w.hit) w.hit = w.hit < .02 ? 0 : w.hit * fade;
      for (const p of bumpers) p.hit *= fade;
      if (banner) banner.t -= dt;
      if (!over && !paused && !document.hidden) {
        comboT -= dt; if (save > 0) save -= dt;
        if (charging) charge = Math.min(1, charge + dt / 900);
        const n = Math.max(1, Math.ceil(dt / 2));
        for (let i = 0; i < n; i++) step(dt / n / 1000);
        if (b) {
          b.trail.push([b.x, b.y]); if (b.trail.length > 7) b.trail.shift();
          // a ball that sleeps somewhere on the table gets a little push
          if (!b.lane && Math.hypot(b.vx, b.vy) < 12) { idle += dt; if (idle > 2500) { b.vy = -320; b.vx = (Math.random() - .5) * 300; idle = 0; } } else idle = 0;
        }
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    reset(); raf = requestAnimationFrame(loop);
    PNL._flipper = () => ({ ball: b && [Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy), b.lane], score, balls, level, mult, hits, gate, save: Math.round(save), over, paused, lit: targets.map(t => t.lit).join(''), rolls: rolls.map(r => r.lit).join(''), flips: flips.map(f => +f.a.toFixed(2)) });
    return () => {
      cancelAnimationFrame(raf); chip.stop();
      removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('pointerup', onPointer); removeEventListener('pointercancel', onPointer);
    };
  }
};
