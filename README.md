# Kartu Penjaga Rimba — Roguelike Deckbuilder

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/golden-tapir-28/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/golden-tapir-28/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Entri untuk [make.fun — Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

Kegelapan merayap ke dalam hutan. Kamu adalah penjaga rimba — dan satu-satunya senjatamu adalah deck kartu. Susun deck-mu selangkah demi selangkah, baca niat musuh sebelum mereka menyerang, pilih jalanmu di peta rimba bercabang, dan kalahkan Raja Kegelapan di lantai 9.

## Cara main

- **Klik kartu** — mainkan ke musuh yang dipilih (klik musuh dulu untuk ganti target)
- **1–5** — mainkan kartu di tangan · **Tab** — ganti target musuh
- **E** — akhiri giliran (musuh beraksi sesuai intent-nya, lalu kamu draw 5 kartu baru)
- **D** — lihat deck · **Esc** — tutup overlay · **R** — ulang run · **M** — suara nyala/mati
- **Klik ruangan bercahaya di peta** — melangkah ke lantai berikutnya

## Yang ditampilkan game

- **Deck & hand**: deck awal 10 kartu (Tebas Daun, Perisai Akar, Jamur Pulih, Panah Cahaya); hadiah pertarungan menawarkan 1 dari 3 kartu baru — serangan ganda, racun, draw, kekuatan permanen, duri, heal
- **Energy counter**: 3 orb energi per giliran, setiap kartu punya biaya; kartu 0-biaya (Angin Segar) memberi energi kembali
- **Musuh dengan intent**: badge di atas setiap musuh menunjukkan serangannya berikutnya — ⚔ damage, 🛡 block, ☠ racun, ✦ buff — lengkap dengan angka dan label Bahasa Indonesia
- **Peta ruangan bercabang**: 9 lantai — pertarungan, elite, tempat istirahat (pulih 14 HP atau Max HP +6), harta karun, dan boss Raja Kegelapan di puncak
- **Run yang berakhir**: menang lawan boss = kemenangan dengan statistik run; HP habis = kalah dan coba lagi dengan deck baru

Suara dibuat sintetis dengan WebAudio (main kartu, kena pukul, heal, hadiah, kemenangan) — tanpa file audio. Game berjalan penuh offline dari file statis, tanpa network. Semua visual digambar dengan CSS/DOM — tanpa gambar unduhan.

## Menjalankan

```sh
node serve.ts
# buka http://localhost:8080
```

## Tangkapan layar

`?shot=cover|play|map|win` menampilkan adegan deterministik (seed 7) untuk screenshot:

- `1-cover.png` — pertarungan lantai 3: dua musuh dengan intent, tangan 5 kartu, energi 3/3
- `2-play.png` — pertarungan elite lantai 6: Golem Lumut teracuni, block 9, kekuatan +2, duri +4
- `3-map.png` — peta rimba di lantai 5: jejak lantai yang sudah dilewati, jalan bercabang ke boss
- `4-win.png` — layar kemenangan setelah Raja Kegelapan tumbang

## Struktur

- `game/index.html` + `game/style.css` — halaman dan tampilan
- `game/src/cards.js` — katalog 16 kartu (serangan, jurus, kekuatan)
- `game/src/enemies.js` — 6 musuh + intent mereka (serang, bertahan, racun, buff)
- `game/src/map.js` — generator peta bercabang 9 lantai sampai boss
- `game/src/game.js` — state run: deck, hand, energi, combat, hadiah, istirahat
- `game/src/render.js` — gambar DOM: kartu, musuh, intent, peta, HUD
- `game/src/audio.js` — efek suara WebAudio sintetis
- `game/src/shots.js` — adegan screenshot deterministik (seed 7)
- `game/src/random.js` — RNG seeded (mulberry32)
- `game/src/main.js` — bootstrap, input keyboard + mouse
- `main.ts` — program penyerahan (Node 22, stdlib only): menyalin `game/` + `screenshots/` ke `/output` dan menulis `dossier.json`

Lisensi: MIT.
