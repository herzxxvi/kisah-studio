# Membuat cerita baru

Satu episode = **naskah** (`tools/script.json`) + **pemeran** (`CAST` di `stage/chars.js`) + **shot list**
(`SHOTS` di `stage/index.html`) + **isyarat musik** (`tools/music.py`). Salin repo/folder untuk tiap episode.

## 1. Naskah — `tools/script.json`

```json
{
  "title": "Sepatu Bapak",
  "names": ["Ujang", "Jang"],
  "forbid": ["Raka"],
  "lead": 0.35,
  "tempo": 1.06,
  "lines": [
    ["L01", "Ujang malu, punya bapak tukang sol sepatu.", 0.5, 0.45, 0.35],
    ["L02", "Sampai suatu pagi, dia lihat kaki bapaknya.", 0.5, 0.45, 0.8]
  ]
}
```

| Kolom | Arti |
|---|---|
| `names` | nama tokoh yang **wajib terdengar** di take yang mengandungnya (cek Whisper) |
| `forbid` | nama lama yang **tidak boleh** terdengar (berguna saat ganti nama tokoh) |
| `lead` | detik hening sebelum kalimat pertama |
| `tempo` | percepatan narasi (1.06 = 6% lebih cepat, terdengar lebih “ngalir”) |
| `lines` | `[id, teks, exaggeration 0.4–0.55, cfg_weight 0.45–0.5, jeda sesudahnya (detik)]` |

Resep cerita yang bikin betah:

1. **Hook 1–3 detik**: konflik atau teaser akhir (“Sampai suatu pagi, dia lihat kaki bapaknya.”).
2. **Setup singkat** (siapa, di mana), **konflik** (ejekan, kemarahan), **titik balik** (pengorbanan tersembunyi),
   **reveal** pelan, **penutup** satu kalimat yang bisa dikutip.
3. 45–80 detik, 15–22 kalimat, satu kalimat = satu gambar.
4. Teks ramah TTS: kalimat pendek, tanda baca jelas, hindari slang berat.

## 2. Pemeran — `CAST` di `stage/chars.js`

```js
ujang: { kid: true, skin: '#f3c79c', hair: '#1c1817', shirt: '#f6f5ef', low: '#b5262e', lowKind: 'shorts',
         leg: 44, torso: 38, headW: 48, headH: 46, arm: 30, sh: 15, hipW: 7, hairStyle: 'fringe', badge: true },
```

- Ukuran dalam **cm** (`leg` panjang kaki, `torso`, `headW/headH`, `arm`, `sh` setengah lebar bahu).
- `lowKind`: `shorts` | `pants` | `skirt`; `hairStyle`: `fringe` | `thin` | `cap` | `pigtails`;
  opsi `mustache`, `wrinkles`, `badge`, `cap` (warna topi), `wide`.

Ekspresi (`setFace({ e })`): `neutral`, `smile`, `laugh`, `mock`, `angry`, `sad`, `cry`, `teary`, `crysmile`,
`shock`, `ashamed`, `soft`. Parameter lain: `m` mulut terbuka 0–1 (pakai `talk(t, on)` untuk gerak bicara),
`b` kedip (`blink(t)`), `lx`/`ly` arah lirikan −1…1.

Pose (`pose({...})`): `armL`/`armR` (radian, 0 = turun, positif = ke luar/atas), `walk` (fase) + `walkAmt`,
`sit` 0–1, `lean`, `headTilt`, `bob`, `squash`. Sepatu: `setShoes('old' | 'new' | 'bare' | 'worn')`.

Properti close-up (kartu 2D detail): `shoeOld`, `shoeNew`, `shoeNoSole`, `bareFeet`, `needle`, `sign` —
tambah sendiri di objek `PROPS`.

## 3. Shot list — `SHOTS` di `stage/index.html`

Satu entri per kalimat; shot dimulai 0.12 detik sebelum kalimatnya dan berakhir saat shot berikutnya mulai.

```js
['L05', 'dusk', (t, u, D) => {          // t = waktu global, u = waktu dalam shot, D = durasi shot
  bapakSewing(t);                         // helper: Bapak duduk menjahit di lapak
  place(ujang, V(1.05, 0.15, -3.35)); ujang.pose({ armL: 0.08 }); ujang.setFace({ e: 'shock', b: blink(t), lx: 1 });
  place(bimo, V(1.95, 0.15, -2.75)); bimo.setFace({ e: 'laugh', m: talk(t, true) * 0.5 });
  cam(K(u, [[0, V(2.75, 1.05, -0.35)], [D, V(2.6, 1.0, -0.7)]]),   // posisi kamera (keyframe)
      V(1.6, 0.82, -3.2),                                           // titik yang dilihat
      { fov: 45, focus: 2.3, ap: 28 });                             // fokus (m) & kekuatan blur
}],
```

Helper: `place(tokoh, posisi)`, `put('namaProp', posisi, rotasi, skala)`, `hand(tokoh, 'L'|'R')` (posisi tangan
untuk memegang prop), `K(u, keyframes, easing)`, `inLine(t, 'L08')`, `fadeIn(u, d)`, `fadeOut(u, D, d)`,
`cam(..., { shake })`. Suasana: `dusk` (sore) / `morn` (pagi) di objek `LOOK`.

Koordinat set (meter): **x** sepanjang jalan, **y** ke atas, **z** ke arah kamera. Fasad ruko di z = −6,
trotoar z −6…−2.5 (tinggi 0.15), jalan z > −2.5. Lapak di (−0.3, −4.6), pintu rumah di (1.3, −6).

Mengecek kamera cepat tanpa render penuh:

```bash
node tools/render.js out/preview --gpu --times 17.5,24,31
```

Aturan kamera portrait: lebar pandang horizontal hanya ±13° ke kiri/kanan — dua tokoh berdampingan butuh jarak
kamera ±3 m; jangan letakkan tokoh di garis antara kamera dan subjek.

## 4. Musik & SFX — `tools/music.py`

Skor ditulis per bagian cerita dan mengacu ke id kalimat (`S('L05')` = waktu mulai L05, `E('L08')` = waktu selesai):
arpeggio (`arpeggio(t0, t1, ['Am','F','C','G'], beat, vel)`), melodi (`melody(t0, [('E5',4), ...], beat, vel)`),
pad strings, dan SFX (`thud`, `noise_sweep`, `ting`, `chirp`). Ubah id/bagian sesuai cerita baru.

## 5. Produksi

```bash
npm run tts && npm run timeline && npm run music
npm run preview          # cek still, perbaiki kamera/posisi bila perlu
npm run render && npm run finish
```
