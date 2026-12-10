<div align="center">

<img src="assets/img/logo.png" alt="Pixel Neon Lab" width="120">

# Pixel Neon Lab

**Tiny neon apps for Windows. Six little arcade games hidden in a lab. Made at night.**

[pixelneonlab.com](https://pixelneonlab.com) · plain HTML, CSS and JavaScript · no build · no trackers

<img src="docs/teleport-glitch.jpg" alt="The neon city, mid teleport glitch" width="49%"> <img src="docs/the-lab.jpg" alt="Inside the lab" width="49%">

</div>

---

## The site

You land in a rainy pixel city at night. The sign flickers on, the stars drift, and one button says **Enter the lab**.

- **The teleport glitch.** Every move between the city, the lab and the apps is a short CRT glitch with its own falling zap sound. The logo always takes you back outside.
- **The clickable lab.** The lab is a real room: the three monitors open our apps, the old TV, the keyboard, the mouse, the controller and the PC tower each hide a game. The plasma lamp changes the mood. The cat is asleep. Don't touch the tiny screen.
- **The apps.** Each one has its own screen, its themes to flip through and its own story ("How it works"):

| App | What it does |
| --- | --- |
| [Pixel Neon Taskbar](https://github.com/Sev7nOfNine/pixel-neon-taskbar) | A neon taskbar and Start menu for Windows 11. |
| [Pixel Neon Smileys](https://github.com/Sev7nOfNine/pixel-neon-smileys) | A pop-up emoji picker with search, shortcuts, Morse and binary. |
| [Pixel Neon Switch Pro 2](https://github.com/Sev7nOfNine/pixel-neon-switch-pro-2) | The Nintendo Switch 2 Pro controller on PC over Bluetooth, seen by games as an Xbox 360 or PS4 pad. |

## The games

Every game has its own song, composed by Ada in code and played live with Web Audio. The music is not a background track: the game moves on its beat.

<table>
<tr>
<td width="50%" valign="top">

### Neon Snake + *Night Drive*
On the old TV. A calm snake on a glowing motherboard. *Night Drive* is a slow synthwave in D minor that never speeds up, the snake shines on the beat and every pixel you eat plays a note of the chord.

<img src="docs/neon-snake.png" alt="Neon Snake">

</td>
<td width="50%" valign="top">

### Morse Signal
On the keyboard. Read the blinking light, dot or dash, and type the letter. The code is written on every key, and hard mode hides it.

### Neon Blocks + *Midnight Stack*
In the PC tower. Built like the real thing: instant moves with auto-repeat, lock delay, SRS wall kicks both ways, hold and three next pieces, real scoring with combos and Back-to-Back. *Midnight Stack* (A minor, 116 BPM) speeds up with the levels; the kick lights the blocks, every cleared line plays an arpeggio.

<img src="docs/neon-blocks.png" alt="Neon Blocks" width="70%">

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Arkaneon + *Ricochet Hearts*
On the mouse. Four levels, four moods (Aurora, Sunset, Arcade, Neon night) on a rainbow wall that flows. Capsules: wide paddle, multi-ball, laser, slow, sticky and extra life. Every brick plays a note, higher and higher until the ball comes back to you.

<img src="docs/arkaneon.png" alt="Arkaneon" width="80%">

</td>
<td width="50%" valign="top">

### Neon Swarm + *Swarm March*
On the controller. Our own neon invaders, shields and a bonus saucer. The swarm walks on *Swarm March*, a C minor bass that falls like a heartbeat, and **the fewer they are, the faster it plays**.

<img src="docs/neon-swarm.png" alt="Neon Swarm" width="80%">

</td>
</tr>
</table>

### Neon Flipper + *Silver Ball Boogie*
On the crate in the corner, under the big plant. A little pinball: two flippers, three bumpers, two slingshots, and four letters on the walls, **N E O N**. Light them all and the next level starts, everything is worth more, and the band changes its song: *Silver Ball Boogie* (a twelve-bar blues that swings), *Tilt Warning* (surf, A minor), *Extra Ball* (D major). Every bumper plays a note of the chord, and a lost ball counts its bonus out loud, beep by beep. The table was painted over a sketch of the game's own walls, so the ball bounces where you see a wall.

### More comfort

Every game has a **volume** knob in its title bar (and the `-` and `+` keys), a **big screen** button (or `F`), sharp pictures up to 4K, and **one song per level**: four songs per game, each in the game's own kind of music. Neon Blocks can be played with **two hands** (the left hand moves, the right hand turns, keeps and drops) or with the arrows alone.

### Play with a controller

Any controller your browser sees works (standard mapping). **Start** or **A** launches a game and plays again after a game over. In Neon Swarm, **A** or **R2** shoots, and holding it keeps firing by itself.

### Online high scores

Neon Snake, Neon Blocks, Arkaneon, Neon Swarm and Neon Flipper share a **Top 10 online**. Make it in and you type your name arcade style, with the keyboard or the controller. Without the API (offline, or a plain local server), the games simply play as usual.

<div align="center"><img src="docs/high-scores.png" alt="Top 10 online after a game over" width="70%"></div>

## Run it locally

No build, no dependencies. From the repository root:

```sh
python -m http.server 8000
```

Then open <http://localhost:8000>. Everything works except the online scores, which need the Worker.

## Deploy

The site runs on **Cloudflare Workers** with static assets, and the scores live in **Workers KV**.

1. Create the KV namespace: `npx wrangler kv namespace create SCORES`
2. Copy `wrangler.example.jsonc` to `wrangler.jsonc` and paste the namespace id.
3. `npx wrangler deploy`

The Worker (`worker/worker.js`) only answers `/api/*`, everything else is served as static files. `.assetsignore` keeps the worker, the docs and the config out of the public files. Add your own domain to the allowed origins at the top of `worker/worker.js`.

The API: `GET /api/scores?game=snake|blocks|arkaneon|swarm|flipper` returns the top 10, `POST /api/scores` with `{ game, name, score }` adds a score (one write every 10 seconds per visitor; only a hash of the address is kept, for 60 seconds).

## Project layout

```
index.html          the whole page
assets/style.css    the neon
assets/main.js      the city, the lab, the teleport, the apps
assets/games.js     five games, their music and the high scores
assets/flipper.js   Neon Flipper, the pinball, and its three songs
assets/img/         backgrounds, logo, icons, app screenshots
worker/worker.js    the high score API (Cloudflare Worker + KV)
```

## License

The code is released under the [GNU GPL v3](LICENSE). Images, fonts and music are listed in [CREDITS.md](CREDITS.md).

---

<div align="center">

**[pixelneonlab.com](https://pixelneonlab.com)**

Made with love by Mel & Ada

</div>
