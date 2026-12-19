<div align="center">

# 🎬 Kisah Studio

**Pabrik video storytelling pendek (Shorts / Reels / TikTok) — karakter 2D cut-out di dunia 3D, narasi TTS open-source, caption per kata, musik sintetis. Semua dirender di komputer sendiri, tanpa langganan.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Three.js](https://img.shields.io/badge/Three.js-r170-black?logo=threedotjs&logoColor=white)](https://threejs.org)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![Playwright](https://img.shields.io/badge/Playwright-headless%20render-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev)
[![PyTorch](https://img.shields.io/badge/PyTorch-CUDA%20%7C%20CPU-EE4C2C?logo=pytorch&logoColor=white)](https://pytorch.org)
[![FFmpeg](https://img.shields.io/badge/FFmpeg-encode%20%26%20mix-007808?logo=ffmpeg&logoColor=white)](https://ffmpeg.org)
[![TTS](https://img.shields.io/badge/TTS-Chatterbox%20Indonesia-8A2BE2)](https://huggingface.co/grandhigh/Chatterbox-TTS-Indonesian)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux-lightgrey)](#-instalasi)
[![GPU](https://img.shields.io/badge/GPU-NVIDIA%20RTX%20(opsional)-76B900?logo=nvidia&logoColor=white)](docs/SETUP-WINDOWS.md)
[![Bahasa](https://img.shields.io/badge/bahasa-Indonesia-red)](#)

<img src="docs/preview.jpg" alt="Cuplikan video Sepatu Bapak" width="100%">

<sub>Cuplikan contoh: <b>“Sepatu Bapak”</b> — 1080×1920, 24 fps, 78 detik, 100% dirender oleh repo ini.</sub>

</div>

---

## Daftar isi

- [Apa ini?](#-apa-ini)
- [Fitur](#-fitur)
- [Contoh cerita: Sepatu Bapak](#-contoh-cerita-sepatu-bapak)
- [Cara kerja (pipeline)](#-cara-kerja-pipeline)
- [Kebutuhan sistem & perkiraan waktu](#-kebutuhan-sistem--perkiraan-waktu)
- [Instalasi](#-instalasi)
- [Membuat video (langkah demi langkah)](#-membuat-video-langkah-demi-langkah)
- [Daftar perintah](#-daftar-perintah)
- [Struktur folder](#-struktur-folder)
- [Membuat cerita baru](#-membuat-cerita-baru)
- [Tips kualitas](#-tips-kualitas)
- [Troubleshooting](#-troubleshooting)
- [Skill untuk Claude Code](#-skill-untuk-claude-code)
- [Lisensi & kredit](#-lisensi--kredit)

---

## 💡 Apa ini?

Kisah Studio adalah kumpulan script untuk membuat **video cerita pendek vertikal** dengan gaya yang sedang ramai di
Shorts/TikTok: karakter **2D datar** (seperti potongan kertas, ekspresi wajah ganti-ganti) yang hidup di dalam
**set 3D** (jalan, ruko, pohon, cahaya sore/pagi), ditambah **narasi**, **caption per kata**, **musik** dan **efek suara**.

Semuanya berjalan **lokal**:

| Bagian | Dibuat dengan | Biaya |
|---|---|---|
| Karakter 2D + ekspresi | Canvas 2D (digambar dengan kode, desain original) | gratis |
| Dunia 3D, cahaya, depth of field | Three.js + tekstur CC0 Poly Haven | gratis |
| Narasi suara | Chatterbox-TTS-Indonesian (open-source, Apache-2.0) | gratis |
| Cek kejelasan narasi + timing caption | faster-whisper | gratis |
| Musik piano + strings, SFX, ambience | disintesis dengan NumPy (bebas lisensi) | gratis |
| Render & encode | Chromium headless (Playwright) + FFmpeg | gratis |

Tidak ada API berbayar yang wajib. Dengan GPU NVIDIA (mis. RTX 3060) satu video ±80 detik bisa selesai dari
narasi sampai MP4 dalam **kurang dari 30 menit**.

## ✨ Fitur

- 🧍 **Karakter cut-out 2D** — kepala, rambut, badan, tangan, kaki terpisah; pose duduk/jalan/lari, lempar barang,
  menepuk kepala; **12 ekspresi** (netral, senyum, ketawa, mengejek, marah, sedih, nangis, berkaca-kaca, senyum haru, kaget, malu, lembut)
  + mulut bergerak saat bicara + kedip otomatis.
- 🏙️ **Set 3D ala kampung kota Indonesia** — deretan ruko dengan papan nama, rolling door, kanopi seng, toren air,
  tiang listrik + kabel, trotoar paving, kanstin hitam-putih, pohon berdaun, rumah dengan pintu kayu & pot bunga,
  lapak tukang sol (meja, kursi, rak sepatu, payung).
- 🌅 **Dua suasana cahaya** — sore keemasan & pagi cerah (HDRI langit + matahari + bayangan lembut).
- 🎥 **Kamera sinematik** — gerak halus per shot, **depth of field** (latar blur), guncangan kamera, fade.
- 🗣️ **Narasi open-source dengan kontrol kualitas** — setiap kalimat dibuat beberapa versi, ditranskrip Whisper,
  dan **otomatis dipilih yang paling jelas**; nama tokoh wajib terdengar benar.
- 🔤 **Caption per kata** ala video viral (2–3 kata, kata kunci kuning, efek “pop”).
- 🎼 **Musik original mengikuti alur cerita** (tenang → tegang → hangat → ceria → hening → klimaks haru) +
  SFX (lemparan, detak jantung, denting, kicau burung, suasana jalan) dan **auto-ducking** di bawah suara.
- ⚡ **Render GPU atau CPU** — `--gpu` untuk kartu grafis, mode CPU (SwiftShader) untuk VPS tanpa GPU;
  render paralel `--jobs N`; render yang terputus **bisa dilanjutkan**.
- 📦 Output **1080×1920, 24 fps, -14 LUFS** (siap YouTube Shorts, TikTok, Reels) + versi ringan untuk HP.

## 📖 Contoh cerita: Sepatu Bapak

> **Ujang** malu punya bapak tukang sol sepatu. Saat teman-temannya mengejek sepatunya yang bolong, Ujang
> melempar sepatu itu ke depan Bapak. Bapak tidak marah — dia hanya tersenyum. Besok paginya sepatu Ujang sudah
> seperti baru… sampai Ujang melihat Bapak bekerja **tanpa alas kaki**: sol baru di sepatunya ternyata sol sepatu
> bapaknya sendiri.

Naskah lengkap ada di [`tools/script.json`](tools/script.json) (20 kalimat), daftar shot di
[`stage/index.html`](stage/index.html) (bagian `SHOTS`).

## 🔧 Cara kerja (pipeline)

```mermaid
flowchart LR
  A[script.json<br/>naskah per kalimat] --> B[tts.py<br/>Chatterbox + Whisper<br/>best-of-N]
  B --> C[assemble.py<br/>vo.wav + timeline.json<br/>timing per kata]
  C --> D[music.py<br/>musik + SFX + ambience]
  C --> E[stage/index.html<br/>Three.js: set 3D + karakter 2D<br/>shot list + caption]
  E --> F[render.js<br/>Chromium headless<br/>frame JPG 1080x1920]
  D --> G[finish.py<br/>mix -14 LUFS + encode H.264]
  F --> G
  G --> H[(out/SepatuBapak.mp4)]
```

1. **Naskah** — setiap kalimat punya id (`L01`…`L20`), teks, tingkat emosi, dan jeda.
2. **Narasi** — `tts.py` membuat suara per kalimat. Tiap take ditranskrip Whisper lalu dibandingkan dengan teks
   (character error rate); take terjelas yang dipakai.
3. **Timeline** — `assemble.py` memotong hening, menyambung kalimat, dan menyimpan waktu mulai setiap kalimat & kata
   ke `stage/timeline.json`.
4. **Panggung** — `stage/index.html` membaca timeline; setiap shot terikat ke id kalimat, jadi animasi selalu
   sinkron dengan narasi meski durasi suara berubah.
5. **Render** — `render.js` membuka panggung di Chromium headless dan memotret setiap frame (`window.__render(t)`
   deterministik → bisa diparalel).
6. **Finishing** — `finish.py` mencampur suara + musik (ducking) + SFX, normalisasi -14 LUFS, encode MP4.

## 🖥️ Kebutuhan sistem & perkiraan waktu

| | Minimal (tanpa GPU) | Disarankan |
|---|---|---|
| OS | Linux / Windows 10+ | Windows 10/11 atau Linux desktop |
| CPU / RAM | 2 core / 8 GB | 6+ core / 16–32 GB |
| GPU | – (render pakai CPU) | NVIDIA RTX (mis. RTX 3060 12 GB) |
| Disk | ±10 GB (model TTS ±3 GB, PyTorch, frame) | SSD |

Waktu untuk video ±78 detik (1.864 frame):

| Tahap | VPS 2 vCPU ARM, tanpa GPU *(terukur)* | RTX 3060 *(perkiraan)* |
|---|---|---|
| Narasi 20 kalimat (1 take) | ±35 menit | ±2–4 menit |
| Render frame | ±3 jam (3 job paralel, ~6 dtk/frame) | ±10–20 menit |
| Mix + encode | ±4 menit | ±2 menit |

> Angka RTX 3060 adalah perkiraan; jalankan `npm run preview` untuk mengukur kecepatan di mesinmu
> (log menampilkan `s/frame` dan nama GPU yang dipakai).

## 📥 Instalasi

- **Windows + GPU NVIDIA (RTX 3060 dll.)** → ikuti **[docs/SETUP-WINDOWS.md](docs/SETUP-WINDOWS.md)** (langkah lengkap dari nol).
- **Linux / VPS** → **[docs/SETUP-LINUX.md](docs/SETUP-LINUX.md)**.

Ringkasnya:

```bash
git clone https://github.com/herzxxvi/kisah-studio.git
cd kisah-studio
npm install                       # Playwright + three.js (otomatis disalin ke stage/lib)
npx playwright install chromium   # browser untuk render
python -m venv .venv              # lalu aktifkan venv
pip install torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cu124   # GPU NVIDIA
pip install -r requirements.txt
npm run assets                    # tekstur, langit HDRI, font (CC0/OFL)
```

FFmpeg harus ada di `PATH` (`ffmpeg -version` harus jalan).

## 🎞️ Membuat video (langkah demi langkah)

```bash
npm run tts        # 1. narasi (otomatis pilih take paling jelas)
npm run timeline   # 2. gabung narasi + timing kata untuk caption
npm run music      # 3. musik, SFX, ambience mengikuti timeline
npm run preview    # 4. cek 8 still di out/preview/ (opsional tapi disarankan)
npm run render     # 5. render semua frame (GPU, 3 job paralel)
npm run finish     # 6. mix audio + encode -> out/SepatuBapak.mp4 dan out/SepatuBapak_hp.mp4
```

Render terputus? Jalankan lagi `npm run render` — frame yang sudah ada dilewati.

## 📋 Daftar perintah

| Perintah | Fungsi |
|---|---|
| `npm run assets` | Unduh tekstur 1k + HDRI + font. `python tools/fetch_assets.py 2k` untuk tekstur lebih tajam. |
| `npm run tts` | Buat narasi yang belum ada & perbaiki yang kurang jelas. Opsi: `python tools/tts.py --best 4 L06`, `--force L10`, `--voice suara.wav` |
| `npm run timeline` | `vo.wav` + `stage/timeline.json`. `--fast` = tanpa Whisper (preview cepat sebelum TTS selesai). |
| `npm run music` | `audio/music.wav`, `audio/sfx.wav`, `audio/amb.wav`. |
| `npm run preview` | Still PNG di detik tertentu: `node tools/render.js out/preview --gpu --times 3,15.5,40` |
| `npm run render` | Semua frame dengan GPU. `npm run render:cpu` untuk mesin tanpa GPU. Opsi: `--jobs N`, `--start`, `--end`. |
| `npm run finish` | Mix + encode MP4 (master CRF 17 + versi HP). |

## 🗂️ Struktur folder

```
kisah-studio/
├─ stage/                  # panggung yang dirender
│  ├─ index.html           # renderer, post-processing (DOF, ACES, grading), SHOT LIST, caption
│  ├─ chars.js             # karakter 2D: bentuk, pakaian, 12 ekspresi, pose, properti close-up
│  ├─ world.js             # set 3D: ruko, jalan, pohon, rumah, lapak, langit
│  ├─ lib/                 # three.js (dibuat otomatis oleh npm install)
│  ├─ assets/              # tekstur/HDRI/font (dibuat oleh npm run assets)
│  └─ timeline.json        # dibuat oleh assemble.py
├─ tools/
│  ├─ script.json          # NASKAH: judul, nama tokoh, kalimat L01..L20
│  ├─ tts.py               # narasi + kontrol kualitas Whisper
│  ├─ assemble.py          # gabung narasi + timing kata
│  ├─ music.py             # skor musik + SFX + ambience (sintetis)
│  ├─ render.js            # render frame (GPU/CPU, paralel, bisa dilanjutkan)
│  ├─ finish.py            # mix + encode
│  ├─ fetch_assets.py      # unduh aset CC0/OFL
│  └─ setup_lib.js         # salin three.js ke stage/lib
├─ docs/                   # panduan setup & membuat cerita
├─ skill/kisah-storytelling/SKILL.md   # skill Claude Code untuk pipeline ini
├─ audio/  out/            # hasil kerja (di-.gitignore)
└─ LICENSE  THIRD_PARTY.md
```

## ✍️ Membuat cerita baru

Panduan lengkap: **[docs/MEMBUAT-CERITA.md](docs/MEMBUAT-CERITA.md)**. Ringkasnya:

1. Tulis naskah di `tools/script.json` (hook di kalimat pertama, 45–80 detik, emosi fiksi).
2. Atur tokoh di `CAST` (`stage/chars.js`) — warna kulit/rambut/baju, gaya rambut, kumis, dsb.
3. Tulis shot list di `SHOTS` (`stage/index.html`) — satu entri per id kalimat: suasana (`dusk`/`morn`),
   posisi tokoh, pose, ekspresi, kamera.
4. Sesuaikan isyarat musik/SFX di `tools/music.py` (mengacu ke id kalimat).
5. `npm run tts && npm run timeline && npm run music && npm run preview` → cek → `npm run render && npm run finish`.

## 🎯 Tips kualitas

- **Teks ramah TTS.** Hindari slang berat (`lo`, `gue`, `nggak` di awal kalimat) — model lebih jelas dengan
  `kamu`, `tidak`/`enggak`. Kata seru pendek (“Nak.”) kadang sulit; gabungkan dengan kalimat lain bila perlu.
- **Emosi jangan terlalu tinggi.** `exaggeration` > 0.55 membuat kata-kata belepotan; skrip sudah membatasinya.
- **Nama tokoh unik** (mis. *Ujang*), cantumkan di `names` agar setiap take wajib menyebut nama itu dengan benar.
- **Kamera portrait sempit.** Lebar pandang horizontal hanya ±27°; jangan taruh tokoh di antara kamera dan subjek,
  dan cek dengan `npm run preview` sebelum render penuh.
- **Hook 1–3 detik pertama** menentukan retensi: buka dengan konflik/teaser (di contoh: kilas kaki telanjang Bapak).

## 🩺 Troubleshooting

| Masalah | Solusi |
|---|---|
| Log render menulis `SwiftShader` padahal pakai `--gpu` | GPU tidak terpakai. Update driver NVIDIA, atau pakai Chrome terpasang: `set CHROME_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe` (Windows) lalu ulangi. |
| `Executable doesn't exist` saat render | Jalankan `npx playwright install chromium`, atau set `CHROME_PATH` ke Chrome/Chromium yang ada. |
| `No module named 'pkg_resources'` | `pip install "setuptools<81"` |
| `torch.cuda.is_available()` = False | Pasang PyTorch versi CUDA (perintah di atas), cek `nvidia-smi`. |
| Narasi belepotan di kalimat tertentu | `python tools/tts.py --best 5 L08` atau sederhanakan teksnya. |
| Caption tidak pas dengan suara | Jalankan ulang `npm run timeline` (tanpa `--fast`) setelah narasi final. |
| Screenshot timeout saat mulai render | Normal di CPU lambat (kompilasi shader); timeout sudah 10 menit, tunggu saja. |

## 🤖 Skill untuk Claude Code

Folder [`skill/kisah-storytelling`](skill/kisah-storytelling/SKILL.md) berisi *skill* yang mengajari Claude Code
seluruh alur ini (menulis cerita, aturan TTS, kamera, render, finishing). Salin ke `~/.claude/skills/` agar
Claude bisa membuat episode baru dengan perintah seperti *“bikin cerita sedih tentang ibu penjual kue”*.

## 📜 Lisensi & kredit

Kode di repo ini dirilis di bawah **[MIT License](LICENSE)** © 2026 herzxxvi.

Komponen pihak ketiga (diunduh saat instalasi, tidak disertakan di repo) memakai lisensinya masing-masing —
lihat **[THIRD_PARTY.md](THIRD_PARTY.md)**: three.js (MIT), Playwright (Apache-2.0), Chatterbox TTS (MIT),
Chatterbox-TTS-Indonesian (Apache-2.0), faster-whisper (MIT), tekstur & HDRI Poly Haven (CC0), font Baloo 2 (OFL).

Karakter, set, cerita *Sepatu Bapak*, dan musik di repo ini adalah karya original.
