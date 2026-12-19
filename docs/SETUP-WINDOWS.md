# Setup di Windows + GPU NVIDIA (contoh: RTX 3060 12 GB, RAM 32 GB)

Panduan ini dari nol sampai video jadi. Semua perintah dijalankan di **PowerShell** (bukan Command Prompt),
kecuali disebutkan lain.

## 1. Pasang program dasar

Buka PowerShell **sebagai Administrator**, lalu:

```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id Python.Python.3.11 -e
winget install --id Gyan.FFmpeg -e
```

Tutup lalu buka lagi PowerShell (biasa, bukan admin), cek:

```powershell
git --version
node -v          # v20 atau lebih baru
python --version # 3.11.x
ffmpeg -version
nvidia-smi       # harus muncul "NVIDIA GeForce RTX 3060"
```

> `nvidia-smi` tidak ada / error → pasang driver terbaru dari https://www.nvidia.com/Download/index.aspx
> (pilih *Game Ready* atau *Studio Driver*), lalu restart.

## 2. Ambil repo

```powershell
cd $HOME\Documents
git clone https://github.com/herzxxvi/kisah-studio.git
cd kisah-studio
```

## 3. Bagian JavaScript (render)

```powershell
npm install
npx playwright install chromium
```

`npm install` otomatis menyalin three.js ke `stage\lib`.

## 4. Bagian Python (narasi, timeline, musik)

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

> Error *“running scripts is disabled”* → jalankan sekali:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` lalu ulangi perintah aktivasi.

Pasang PyTorch **versi CUDA** dulu (penting — tanpa ini TTS jalan di CPU dan 10–20x lebih lambat):

```powershell
pip install torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cu124
pip install -r requirements.txt
python -c "import torch; print(torch.cuda.is_available(), torch.cuda.get_device_name(0))"
```

Harus tercetak `True NVIDIA GeForce RTX 3060`.

## 5. Unduh aset gratis

```powershell
npm run assets
```

(tekstur Poly Haven CC0, langit HDRI, font Baloo 2 — ±40 MB)

## 6. Buat videonya

Pastikan venv aktif (ada `(.venv)` di awal baris PowerShell), lalu:

```powershell
npm run tts        # pertama kali mengunduh model TTS ±3 GB dan Whisper ±500 MB
npm run timeline
npm run music
npm run preview    # buka folder out\preview, cek gambarnya
npm run render
npm run finish
```

Hasil: `out\SepatuBapak.mp4` (master) dan `out\SepatuBapak_hp.mp4` (lebih kecil).

## 7. Pastikan GPU benar-benar dipakai

Di awal `npm run preview` / `npm run render` ada baris:

```
WebGL renderer: ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 ...)
```

Kalau tertulis **SwiftShader**, render memakai CPU. Coba pakai Google Chrome yang terpasang:

```powershell
$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npm run preview
```

Atur jumlah job paralel sesuai mesin (`--jobs 2`…`4`):

```powershell
node tools/render.js out/frames --gpu --jobs 4
```

## 8. Perkiraan waktu di RTX 3060

| Tahap | Perkiraan |
|---|---|
| Narasi 20 kalimat (dengan cek kualitas) | 3–8 menit |
| Render 1.864 frame | 10–20 menit |
| Finish | 1–2 menit |

(perkiraan; angka sebenarnya tampil di log `s/frame` dan di log TTS)

## Masalah umum

- **`pip install chatterbox-tts` gagal di numpy** → pastikan Python 3.11, lalu `pip install "numpy<2"` dulu.
- **`No module named 'pkg_resources'`** → `pip install "setuptools<81"`.
- **CUDA out of memory** saat TTS → tutup aplikasi lain yang memakai GPU (game, browser dengan banyak tab video).
- **Antivirus memperlambat render** → kecualikan folder `kisah-studio\out`.
