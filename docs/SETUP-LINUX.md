# Setup di Linux / VPS

Teruji di Ubuntu 24.04 (ARM64, 2 vCPU, 11 GB RAM, tanpa GPU). Dengan GPU NVIDIA di Linux desktop, langkahnya sama;
tambahkan `--gpu` saat render.

```bash
sudo apt install -y git ffmpeg python3-venv nodejs npm
git clone https://github.com/herzxxvi/kisah-studio.git && cd kisah-studio
npm install
npx playwright install --with-deps chromium
python3 -m venv .venv && . .venv/bin/activate
pip install torch==2.6.0 torchaudio==2.6.0            # CPU; untuk NVIDIA tambahkan --index-url .../cu124
pip install -r requirements.txt
python tools/fetch_assets.py
```

Membuat video (tanpa GPU):

```bash
python tools/tts.py
python tools/assemble.py
python tools/music.py
node tools/render.js out/preview --times 2,20,40,60      # cek still
node tools/render.js out/frames --jobs 3                   # CPU: 3 job untuk 2 core
python tools/finish.py
```

Catatan VPS:

- Render CPU memakai SwiftShader: ±6 detik/frame efektif dengan 3 job di 2 vCPU (±3 jam untuk 78 detik video).
  Jalankan di `tmux`/`screen` atau `nohup` agar tidak mati saat SSH putus; render yang terputus bisa dilanjutkan.
- Sudah punya Chromium sendiri? `export CHROME_PATH=/path/ke/chrome`.
- Mode `--jobs` paling efektif sekitar 1.5× jumlah core.
