---
name: kisah-storytelling
description: Produce short vertical storytelling videos (YouTube Shorts / TikTok / Reels) in the "2D cut-out characters inside a 3D world" style with the kisah-studio pipeline — emotional fiction script in Indonesian, open-source TTS narration with Whisper quality control, word-by-word captions, synthesized music/SFX, Three.js render (GPU or CPU) and FFmpeg finishing. Use it whenever the user wants a new story/episode ("bikin cerita", "video storytelling", "kisah sedih", "konten cerita fiksi", "kayak video garis/kartun cerita"), wants to change a character, name, shot, camera, expression, voice or music in such a video, asks to re-render or speed up rendering, or wants to set the pipeline up on a new machine.
---

# Kisah storytelling videos

Repo: `kisah-studio` (MIT). Everything needed is inside it; read `README.md` and `docs/MEMBUAT-CERITA.md` first.

## The pipeline (always in this order)

| Step | Command | Output |
|---|---|---|
| 1 script | edit `tools/script.json` | lines `[id, text, exaggeration, cfg, pause]`, `names`, `forbid`, `tempo` |
| 2 cast | edit `CAST` in `stage/chars.js` | 2D characters drawn with Canvas2D |
| 3 shots | edit `SHOTS` in `stage/index.html` | one entry per line id: look, positions, poses, faces, camera |
| 4 voice | `python tools/tts.py` | `audio/lines/Lxx.wav` (best-of-N, Whisper-scored) |
| 5 timeline | `python tools/assemble.py` | `audio/vo.wav`, `stage/timeline.json` (line + word times) |
| 6 score | `python tools/music.py` | `audio/music.wav`, `sfx.wav`, `amb.wav` |
| 7 check | `node tools/render.js out/preview [--gpu] --times a,b,c` | stills — LOOK at them before a full render |
| 8 render | `node tools/render.js out/frames [--gpu] --jobs N` | `out/frames/f00000.jpg…` (resumable) |
| 9 finish | `python tools/finish.py` | `out/<Title>.mp4` + `out/<Title>_hp.mp4`, -14 LUFS |

Shots, music cues and captions are keyed to **line ids**, so voice durations can change freely: rerun steps 5–6
and everything re-syncs.

## Story rules (what worked)

- Indonesian, emotional **fiction**, 45–80 s, 15–22 lines. Hook in the first line (a teaser of the ending:
  "Sampai suatu pagi, dia lihat kaki bapaknya."), then setup → conflict → hidden sacrifice → slow reveal →
  one quotable closing line.
- One line = one picture. New visual every 2–4 s.
- **Names:** pick an uncommon, local name. The owner rejected *Raka* and *Dion* as overused and chose *Ujang*
  (friends call him "Jang!"). Put names in `names` (must be heard) and old names in `forbid`.
- Captions are the only on-screen text (2–3 words, keywords yellow) plus diegetic signs in the set.

## TTS rules (Chatterbox-TTS-Indonesian)

- `exaggeration` above ~0.55 slurs Indonesian words — `tts.py` caps it at 0.5/0.55. Emotion comes from the
  wording and the music, not from the slider.
- Avoid heavy slang the model garbles: `lo` → `kamu`, `nggak` → `enggak`/`tidak`, `ajarin` → `ajari`.
  Very short lines ("Besok pagi, ya, Nak.") score worse; error ≤ 0.12 is fine.
- Always let `tts.py` score takes (character error rate vs script, +0.3 if a `names` entry is missing or a
  `forbid` name is heard). If the kept take says a word slightly differently ("nginjak" vs "menginjak"),
  change the script text to match the audio so captions stay right.
- Voice cloning (`--voice ref.wav`) only with a voice the user owns or has permission for.
- ElevenLabs is optional; when it has credits it gives more natural emotion (voice "Reksa" YhG8p25E84IIe69ViSuj
  was picked for this style), drop the files into `audio/lines/Lxx.wav` and continue at step 5.

## Camera / staging rules

- Portrait 1080×1920 with fov 45 sees only ±13° horizontally: two characters side by side need ~3 m camera
  distance; stage in depth instead. Never put a character on the line between camera and subject (check stills).
- Characters and props are camera-facing cards (billboards) — side-view props (shoes, feet) read best when
  the camera looks at them roughly head-on.
- Close-ups of small details (shoe hole, cracked heels, sole-less shoe) use the big `PROPS` cards in `chars.js`,
  hiding the character's own foot card for that shot.
- Keep foreground clutter (signs, tools on tables) out of the lens; move set pieces rather than fight them.
- Wide establishing shot early, medium shots for dialogue, low close-ups for the reveal, a slow crane-up to end.

## Rendering facts

- `--gpu` uses the real GPU (log prints `WebGL renderer: ANGLE (NVIDIA …)`). If it prints SwiftShader the GPU
  is not used — set `CHROME_PATH` to an installed Chrome.
- CPU (SwiftShader) on a 2-vCPU VPS: ~6 s/frame effective with `--jobs 3` (≈3 h for 78 s). First frame
  compiles shaders slowly (screenshot timeout is 10 min).
- Long renders: run under tmux/nohup; if a background task is killed, just start the same command again —
  existing frames are skipped.
- The page is deterministic (`Math.random` is seeded, `window.__render(t)` is pure), so shards can be mixed.

## Checklist before delivering

1. Stills of every shot look right (no blocked faces, nothing cut off, captions not over faces).
2. `tts.py` log shows every line ≤ ~0.12 error and correct names.
3. `finish.py` printed both files; duration matches `timeline.json` total.
4. Tell the user honestly what you could not verify (you cannot listen to audio — ask them to check voice/music).
