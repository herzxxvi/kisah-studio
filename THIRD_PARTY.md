# Komponen pihak ketiga

Tidak ada file pihak ketiga yang disimpan di repo ini; semuanya diunduh saat instalasi (`npm install`,
`pip install`, `npm run assets`, unduhan model otomatis dari Hugging Face).

| Komponen | Dipakai untuk | Lisensi |
|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) | render 3D di browser | MIT |
| [Playwright](https://github.com/microsoft/playwright) | Chromium headless untuk render frame | Apache-2.0 |
| [Chatterbox TTS](https://github.com/resemble-ai/chatterbox) (Resemble AI) | mesin TTS | MIT |
| [grandhigh/Chatterbox-TTS-Indonesian](https://huggingface.co/grandhigh/Chatterbox-TTS-Indonesian) | bobot TTS bahasa Indonesia | Apache-2.0 |
| [faster-whisper](https://github.com/SYSTRAN/faster-whisper) + model Whisper small | cek kejelasan narasi, timing caption | MIT |
| [PyTorch](https://pytorch.org), [librosa](https://librosa.org), [NumPy](https://numpy.org) | komputasi audio | BSD / ISC |
| [FFmpeg](https://ffmpeg.org) | mix audio & encode video | LGPL/GPL (dipasang terpisah) |
| [Poly Haven](https://polyhaven.com) tekstur & HDRI | material 3D & langit | CC0 |
| [Baloo 2](https://fonts.google.com/specimen/Baloo+2) | font caption & papan nama | SIL OFL 1.1 |

Chatterbox menyisipkan watermark audio tak terdengar (Perth) pada hasil TTS.
Kloning suara (`--voice`) hanya untuk suara milik sendiri atau dengan izin pemiliknya.
