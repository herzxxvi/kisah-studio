"""Narration with open-source TTS (Chatterbox, Indonesian fine-tune) + automatic quality check.

    python tools/tts.py                 # generate every missing line, then fix unclear ones (best of 3)
    python tools/tts.py --best 4 L06    # retry line L06 with up to 4 takes, keep the clearest
    python tools/tts.py --force L10     # throw away the current take of L10 and redo it
    python tools/tts.py --voice ref.wav # clone a voice from a 5-15 s reference clip (use only voices you own)

Every take is transcribed with faster-whisper and compared with the script text (character error rate).
The take with the lowest error wins; a take that misses a hero name listed in script.json "names" is penalised.
Runs on an NVIDIA GPU automatically when PyTorch sees CUDA, otherwise on the CPU (much slower).
"""
import argparse, difflib, json, os, re, shutil, sys, time
import numpy as np, torch, torchaudio, librosa
from chatterbox.tts import ChatterboxTTS
from huggingface_hub import hf_hub_download
from safetensors.torch import load_file
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('lines', nargs='*', help='line ids (default: all)')
ap.add_argument('--best', type=int, default=3, help='max takes per unclear line')
ap.add_argument('--keep', type=float, default=0.12, help='keep an existing take whose error is below this')
ap.add_argument('--force', action='store_true', help='ignore existing takes of the given lines')
ap.add_argument('--voice', help='reference wav for voice cloning')
ap.add_argument('--model', default='grandhigh/Chatterbox-TTS-Indonesian')
a = ap.parse_args()

dev = 'cuda' if torch.cuda.is_available() else 'cpu'
if dev == 'cpu': torch.set_num_threads(os.cpu_count() or 2)
print('device:', dev, torch.cuda.get_device_name(0) if dev == 'cuda' else '', flush=True)
cfg = json.load(open(f'{ROOT}/tools/script.json', encoding='utf-8'))
names = [n.lower() for n in cfg.get('names', [])]
forbid = [n.lower() for n in cfg.get('forbid', [])]

m = ChatterboxTTS.from_pretrained(device=dev)
m.t3.load_state_dict(load_file(hf_hub_download(a.model, 't3_cfg.safetensors'), device='cpu'))
W = WhisperModel('small', device=dev, compute_type='float16' if dev == 'cuda' else 'int8')
norm = lambda s: re.sub(r'[^a-z ]', '', s.lower().replace('-', ' ')).split()

def score(text, wav):
    y, _ = librosa.load(wav, sr=16000)
    segs, _ = W.transcribe(y, language='id', beam_size=5)
    got = ' '.join(s.text for s in segs)
    ta, tb = ' '.join(norm(text)), ' '.join(norm(got))
    e = 1 - difflib.SequenceMatcher(None, ta, tb).ratio()
    for n in names:                       # the hero's name must be heard
        if re.search(r'\b' + n + r'\b', ta) and not re.search(r'\b' + n, tb): e += 0.3
    for n in forbid:                      # old / unwanted names must not be heard
        if re.search(r'\b' + n + r'\b', tb): e += 0.3
    return e, got.strip()

os.makedirs(f'{ROOT}/audio/lines', exist_ok=True)
want = set(a.lines)
for lid, text, ex, cfgw, _pause in cfg['lines']:
    if want and lid not in want: continue
    cur = f'{ROOT}/audio/lines/{lid}.wav'
    best = None
    if os.path.exists(cur) and not a.force:
        e, got = score(text, cur); best = (e, cur, got)
        print(f'{lid} current {e:.3f}  {got}', flush=True)
        if e < a.keep: print(lid, 'KEEP', flush=True); continue
    for k in range(a.best):
        torch.manual_seed(100 + k * 17)
        t0 = time.time()
        # high "exaggeration" sounds more emotional but slurs Indonesian words -> cap it
        w = m.generate(text, audio_prompt_path=a.voice, exaggeration=min(ex, 0.5 if k == 0 else 0.55),
                       cfg_weight=max(cfgw, 0.45), temperature=0.7)
        p = f'{ROOT}/audio/lines/{lid}.take{k}.wav'; torchaudio.save(p, w, m.sr)
        e, got = score(text, p)
        print(f'{lid} take {k}: err {e:.3f} ({w.shape[-1] / m.sr:.1f}s audio in {time.time() - t0:.0f}s)  {got}', flush=True)
        if best is None or e < best[0]: best = (e, p, got)
        if e < 0.06: break
    if best[1] != cur:
        if os.path.exists(cur): shutil.move(cur, f'{ROOT}/audio/lines/{lid}.old.wav')
        shutil.copy(best[1], cur)
    print(f'{lid} PICK {os.path.basename(best[1])} err {best[0]:.3f}', flush=True)
print('ALL DONE')
