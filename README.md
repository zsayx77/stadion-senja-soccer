# stadion-senja-soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/zsayx77/stadion-senja-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/zsayx77/stadion-senja-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Stadion Senja — sepak bola 5 lawan 5 di bawah lampu senja: **Senja Strikers** (oranye) melawan **Ombak Biru** (biru). Game 2D canvas yang jalan offline dari file statis, dimainkan dengan keyboard + mouse di desktop browser.

## Run it

```sh
node serve.ts
```

Lalu buka http://localhost:8080 — atau buka `game/index.html` lewat server statis apa pun.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>

## Main

- **WASD / Panah** gerak, **SPACE / X** umpan, **C** tembak, **SHIFT** sprint (pakai stamina, habis = lambat, regen saat jalan santai), **klik mouse** umpan ke arah kursor, **P** jeda, **M** suara, **D** demo (AI main sendiri), **ENTER** kick-off / main lagi.
- Pertandingan 2 menit (atau `?minutes=N`); gol terbanyak menang. Layar full-time menampilkan skor akhir.

## Yang ada di dalam game

- Lapangan ber-marking lengkap (garis tengah, lingkaran tengah, kotak penalti, titik penalti, lengkung sudut), dua gawang berjaring, dua tim 5v5, bola dengan fisika (gesekan, pantul, tembakan melambung dengan bayangan dan jejak).
- Scoreboard + jam mundur di atas; match berakhir dan layar full-time muncul.
- Passing dengan lead ke rekan setim, pressing lawan, kiper AI yang menutup sudut dan menepis tembakan, stamina sprint, ganti pemain otomatis ke yang terdekat bola.
- Polish: banner GOOOL! + confetti, penonton (deretan titik di tribun) yang melompat saat gol, screen shake saat tembakan keras, suara peluit/tendangan/sorakan yang disintesis WebAudio (tanpa file eksternal).

## Struktur source

- `game/src/config.js` — semua angka: layout lapangan, tim, formasi, tuning.
- `game/src/input.js` — keyboard + mouse.
- `game/src/ball.js` — fisika bola dan garis gawang.
- `game/src/players.js` — pemain, stamina, AI (support, pressing, kiper), tekel.
- `game/src/audio.js` — suara synth WebAudio.
- `game/src/match.js` — alur pertandingan: fase, jam, gol, kick-off.
- `game/src/render.js` — semua gambar di canvas.
- `game/src/main.js` — boot + frame loop.
- `main.ts` — hand-in: menyalin `game/` + `screenshots/` dan menulis `dossier.json` (Node 22, stdlib only).

Karya orisinal — nama, tim, dan aset dibuat sendiri; tidak meniru game komersial.
