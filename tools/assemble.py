"""Join the narration lines into audio/vo.wav and write stage/timeline.json (line + word timings for captions).

    python tools/assemble.py            # word timings from faster-whisper (accurate captions)
    python tools/assemble.py --fast     # spread words by length (no whisper, for quick previews)
Lines that have no audio yet get an estimated duration, so the stage can be previewed before TTS is done.
"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = json.load(open(f'{ROOT}/tools/script.json', encoding='utf-8'))
LEAD, TEMPO = cfg.get('lead', 0.35), cfg.get('tempo', 1.0)
FAST = '--fast' in sys.argv
def dur(p):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout)
if not FAST:
    import librosa
    from faster_whisper import WhisperModel
    try:
        import torch; dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    except ImportError: dev = 'cpu'
    M = WhisperModel('small', device=dev, compute_type='float16' if dev == 'cuda' else 'int8')
t = LEAD; lines, parts = [], []
for lid, text, _ex, _cfg, pause in cfg['lines']:
    raw, p = f'{ROOT}/audio/lines/{lid}.wav', f'{ROOT}/audio/lines/{lid}.trim.wav'
    have = os.path.exists(raw)
    if have:  # trim silence at both ends, apply tempo
        af = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse'
        if TEMPO != 1: af += f',atempo={TEMPO}'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', raw, '-af', af, '-ar', '44100', '-ac', '1', p], check=True)
        d = dur(p)
    else:
        d = len(text) / 15.5
    toks = text.split(); W = None
    if have and not FAST:
        y, _ = librosa.load(p, sr=16000)
        segs, _ = M.transcribe(y, language='id', word_timestamps=True, beam_size=5, initial_prompt=text)
        ww = [w for s in segs for w in s.words]
        if len(ww) == len(toks):
            W = [dict(w=toks[i], s=round(t + ww[i].start, 3), e=round(t + ww[i].end, 3)) for i in range(len(toks))]
        else:
            print(f'{lid}: whisper heard {len(ww)} words, script has {len(toks)} -> spreading by length')
    if W is None:
        tot = sum(len(x) + 1 for x in toks); acc = 0; W = []
        for x in toks:
            s0 = t + d * acc / tot; acc += len(x) + 1
            W.append(dict(w=x, s=round(s0, 3), e=round(t + d * acc / tot, 3)))
    lines.append(dict(id=lid, s=round(t, 3), e=round(t + d, 3), text=text, real=have, words=W))
    parts.append((p if have else None, d, pause)); t += d + pause
total = round(t + 0.4, 3)
json.dump(dict(total=total, lead=LEAD, lines=lines), open(f'{ROOT}/stage/timeline.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
# concatenate (silence for missing lines and pauses)
inputs, labels = [], []
def sil(d):
    inputs.extend(['-f', 'lavfi', '-t', f'{d:.3f}', '-i', 'anullsrc=r=44100:cl=mono']); labels.append(f'[{len(labels)}]')
sil(LEAD)
for p, d, pause in parts:
    if p: inputs.extend(['-i', p]); labels.append(f'[{len(labels)}]')
    else: sil(d)
    sil(pause)
os.makedirs(f'{ROOT}/audio', exist_ok=True)
subprocess.run(['ffmpeg', '-y', '-v', 'error', *inputs, '-filter_complex', ''.join(labels) + f'concat=n={len(labels)}:v=0:a=1[a]', '-map', '[a]', f'{ROOT}/audio/vo.wav'], check=True)
print(f'total {total}s, {sum(l["real"] for l in lines)}/{len(lines)} lines have audio')
