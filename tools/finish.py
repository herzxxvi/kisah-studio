"""Mix narration + music + SFX + ambience and encode the final video.

    python tools/finish.py        # -> out/<title>.mp4 (master) and out/<title>_hp.mp4 (smaller, for phones)
Music is ducked under the voice (sidechain), the mix is normalised to -14 LUFS (YouTube / TikTok / Reels).
"""
import json, os, re, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = json.load(open(f'{ROOT}/stage/timeline.json', encoding='utf-8'))['total']
title = re.sub(r'[^A-Za-z0-9]+', '', json.load(open(f'{ROOT}/tools/script.json', encoding='utf-8')).get('title', 'Kisah')) or 'Kisah'
A = lambda *p: os.path.join(ROOT, *p)
run = lambda *c: subprocess.run(['ffmpeg', '-y', '-v', 'error', *c], check=True)
fc = ('[0]aresample=44100,pan=stereo|c0=c0|c1=c0,highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,'
      'loudnorm=I=-16:TP=-2:LRA=8,asplit=2[vo][sc];'
      '[1]volume=-15dB[mu0];[mu0][sc]sidechaincompress=threshold=0.04:ratio=5:attack=30:release=450[mu];'
      '[2]volume=-6dB[fx];[3]volume=-8dB[am];'
      f'[vo][mu][fx][am]amix=inputs=4:normalize=0,atrim=0:{T},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[out]')
run('-i', A('audio/vo.wav'), '-i', A('audio/music.wav'), '-i', A('audio/sfx.wav'), '-i', A('audio/amb.wav'),
    '-filter_complex', fc, '-map', '[out]', '-ac', '2', A('audio/mix.wav'))
master, hp = A('out', f'{title}.mp4'), A('out', f'{title}_hp.mp4')
run('-framerate', '24', '-i', A('out/frames/f%05d.jpg'), '-i', A('audio/mix.wav'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
    '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '192k', '-shortest', master)
run('-i', master, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-maxrate', '6M', '-bufsize', '12M', '-c:a', 'copy', '-movflags', '+faststart', hp)
for f in (master, hp): print(f, round(os.path.getsize(f) / 1e6, 1), 'MB')
