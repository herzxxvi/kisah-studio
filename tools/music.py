"""Original synthesized score + SFX for 'Sepatu Bapak', laid out on stage/timeline.json.
   Writes audio/music.wav, audio/sfx.wav, audio/amb.wav (44.1 kHz stereo)."""
import json, os
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100
TL = json.load(open(f'{ROOT}/stage/timeline.json'))
L = {l['id']: l for l in TL['lines']}
T = TL['total'] + 1.0
N = int(T * SR)
rng = np.random.default_rng(7)

def buf(): return np.zeros((2, N), np.float32)
NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
def hz(n):
    name, octv = n[:-1], int(n[-1]); return 440.0 * 2 ** ((NOTE[name] + 12 * (octv + 1) - 69) / 12)

def add(out, t0, sig, pan=0.0, gain=1.0):
    i = int(t0 * SR)
    if i >= N or i + len(sig) <= 0: return
    if i < 0: sig = sig[-i:]; i = 0
    sig = sig[:N - i]
    out[0, i:i + len(sig)] += sig * gain * np.sqrt(0.5 * (1 - pan))
    out[1, i:i + len(sig)] += sig * gain * np.sqrt(0.5 * (1 + pan))

def piano(f, dur, vel=0.5):
    """additive piano-ish tone: inharmonic partials, per-partial decay, two detuned strings, hammer thump"""
    length = dur + 1.6; n = int(length * SR); t = np.arange(n) / SR
    B = 0.00035; tau0 = 2.8 * (220 / f) ** 0.35
    s = np.zeros(n)
    bright = 0.6 + vel * 0.9
    for k in range(1, 11):
        fk = f * k * np.sqrt(1 + B * k * k)
        if fk > 12000: break
        a = (1 / k ** (2.1 - bright * 0.6)) * (0.8 if k == 2 else 1)
        tau = tau0 / (1 + 0.55 * (k - 1))
        env = np.exp(-t / tau)
        for d in (-0.0006, 0.0006):
            s += a * env * np.sin(2 * np.pi * fk * (1 + d) * t + rng.uniform(0, 6.28))
    att = np.minimum(1, t / 0.004)
    rel = np.where(t < dur, 1.0, np.exp(-(t - dur) / 0.22))
    s = s * att * rel
    hn = int(0.012 * SR); s[:hn] += rng.normal(0, 0.15, hn) * np.exp(-np.arange(hn) / (0.003 * SR)) * vel
    return (s / 6.0 * vel).astype(np.float32)

def pad(freqs, dur, vol=0.08, att=1.6, relt=2.2):
    """warm string pad: band-limited saws with vibrato"""
    length = dur + relt; n = int(length * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        for det in (-0.003, 0.0, 0.0035):
            vib = 1 + 0.003 * np.sin(2 * np.pi * (5.1 + det * 100) * t + rng.uniform(0, 6))
            ph = 2 * np.pi * np.cumsum(f * (1 + det) * vib) / SR
            for k in range(1, 14):
                if f * k > 7000: break
                s += np.sin(k * ph) / k ** 1.6
    env = np.minimum(1, t / att) * np.where(t < dur, 1, np.exp(-(t - dur) / (relt / 3)))
    return (s * env * vol / (len(freqs) * 3)).astype(np.float32)

def reverb(x, secs=2.6, decay=1.1, mix=0.32):
    n = int(secs * SR); t = np.arange(n) / SR
    out = np.empty_like(x)
    for c in range(2):
        ir = rng.normal(0, 1, n) * np.exp(-t / (decay / 3))
        ir[:int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))
        ir /= np.sqrt(np.sum(ir ** 2))
        m = len(x[c]) + n
        size = 1 << (m - 1).bit_length()
        wet = np.fft.irfft(np.fft.rfft(x[c], size) * np.fft.rfft(ir, size), size)[:len(x[c])]
        out[c] = x[c] * (1 - mix) + wet * mix * 1.4
    return out

# ------------------------------------------------------------- score
CH = {'Am': ['A2', 'E3', 'A3', 'C4', 'E4'], 'F': ['F2', 'C3', 'F3', 'A3', 'C4'], 'C': ['C3', 'G3', 'C4', 'E4', 'G4'],
      'G': ['G2', 'D3', 'G3', 'B3', 'D4'], 'Em': ['E2', 'B2', 'E3', 'G3', 'B3'], 'Dm': ['D3', 'A3', 'D4', 'F4', 'A4'],
      'E': ['E2', 'B2', 'E3', 'G#3', 'B3'], 'Fmaj7': ['F2', 'C3', 'E3', 'A3', 'C4'], 'Cadd9': ['C3', 'G3', 'D4', 'E4', 'G4']}
music = buf(); strings = buf()

def arpeggio(t0, t1, prog, beat, vel, octave_up=0, pattern=(0, 1, 2, 3, 4, 3, 2, 1), cut=None):
    t = t0; i = 0; bar = beat * len(pattern)
    while t < t1 - 0.05:
        ch = CH[prog[i % len(prog)]]
        for j, p in enumerate(pattern):
            tt = t + j * beat
            if tt >= t1 or (cut and tt >= cut): break
            n = ch[p]; f = hz(n) * (2 ** octave_up)
            v = vel * (1.15 if j == 0 else 0.85) * (0.92 + 0.16 * rng.random())
            add(music, tt + rng.normal(0, 0.006), piano(f, beat * (2.5 if j == 0 else 1.6), v), pan=-0.25 + 0.5 * (p / 4))
        t += bar; i += 1

def melody(t0, notes, beat, vel):
    t = t0
    for n, d in notes:
        if n != '-': add(music, t, piano(hz(n), beat * d * 0.95, vel), pan=0.15)
        t += beat * d
    return t

def chords_pad(t0, prog, chord_dur, t1, vol):
    t = t0; i = 0
    while t < t1 - 0.1:
        ch = CH[prog[i % len(prog)]]
        add(strings, t, pad([hz(n) for n in ch[1:4]], min(chord_dur, t1 - t), vol))
        t += chord_dur; i += 1

S = lambda k: L[k]['s']; E = lambda k: L[k]['e']
beat = 0.32
# A: intro → end of L04, gentle
arpeggio(0.0, S('L05') - 0.1, ['Am', 'F', 'C', 'G'], beat, 0.34)
melody(S('L01') + 0.2, [('E5', 4), ('D5', 2), ('C5', 2), ('C5', 4), ('B4', 2), ('A4', 2), ('A4', 6), ('-', 2), ('G4', 2), ('A4', 2), ('C5', 4), ('B4', 8)], beat, 0.28)
# B: conflict L05 → L08: sparse low hits + drone
t = S('L05')
while t < E('L08'):
    add(music, t, piano(hz('A1'), 1.0, 0.42), pan=-0.2); add(music, t + 0.02, piano(hz('E2'), 1.0, 0.3))
    t += 1.28
add(strings, S('L05'), pad([hz('A2'), hz('E3'), hz('Bb3')], E('L08') - S('L05'), 0.07, att=2.5))
add(music, S('L07') + 1.05, piano(hz('D#2'), 1.4, 0.55)); add(music, S('L07') + 1.05, piano(hz('A2'), 1.4, 0.45))  # throw lands
# C: tender, Bapak smiles → dip
arpeggio(S('L09') - 0.2, E('L10') + 0.6, ['F', 'C', 'G', 'Am'], beat * 1.25, 0.3)
add(strings, S('L09'), pad([hz(n) for n in ['F3', 'A3', 'C4']], E('L10') - S('L09') + 0.4, 0.06, att=2.0))
# D: morning, bright and light
arpeggio(S('L11') - 0.1, S('L14') + 1.15, ['C', 'G', 'Am', 'F'], 0.24, 0.32, octave_up=1, pattern=(0, 2, 1, 3, 2, 4, 3, 2), cut=S('L14') + 1.15)
# E: the stop — silence. F: sad theme
t0 = S('L15') + 0.3
for k, n in enumerate(['A3', 'E4', 'C4', 'A3', 'F3', 'C4', 'A3', 'E3']):
    add(music, t0 + k * 0.9, piano(hz(n), 1.6, 0.28), pan=-0.1)
add(strings, S('L15'), pad([hz(n) for n in ['A2', 'E3', 'C4']], E('L17') - S('L15') + 0.5, 0.05, att=3.0))
t = S('L16') + 0.2
for ch in ['Am', 'F', 'Am', 'F', 'Dm', 'E']:
    if t > E('L17') + 0.6: break
    for j, n in enumerate(CH[ch][:3]): add(music, t + j * 0.04, piano(hz(n), 1.6, 0.26))
    t += 1.6
# G: emotional theme with swell
g0 = S('L18') - 0.3
prog = ['F', 'G', 'Em', 'Am', 'F', 'G', 'Cadd9', 'Cadd9']
arpeggio(g0, T - 1.0, prog, 0.3, 0.33)
chords_pad(g0, prog, 0.3 * 8, T - 1.5, 0.11)
melody(S('L19') - 0.6, [('A4', 3), ('G4', 1), ('E4', 4), ('G4', 3), ('F4', 1), ('D4', 4), ('B3', 2), ('C4', 2), ('D4', 2), ('E4', 2), ('C4', 8),
                        ('A4', 3), ('B4', 1), ('C5', 4), ('B4', 3), ('A4', 1), ('G4', 4), ('E5', 8), ('D5', 4), ('C5', 8)], 0.3, 0.34)
# master fade at the end
fade = np.ones(N); fe = int((T - 1.0) * SR); fs = int((T - 4.0) * SR); fade[fs:fe] = np.linspace(1, 0, fe - fs); fade[fe:] = 0
mix = reverb(music + strings * 0.9) * fade
mix /= max(1e-6, np.abs(mix).max()) / 0.8

# ------------------------------------------------------------- SFX + ambience
sfx = buf(); amb = buf()
def noise_sweep(dur, f0, f1, vol=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.normal(0, 1, n); X = np.fft.rfft(x); fr = np.fft.rfftfreq(n, 1 / SR)
    out = np.zeros(n)
    seg = 8
    for i in range(seg):  # time-varying band via overlapping segments
        fc = f0 + (f1 - f0) * (i / (seg - 1)); band = np.exp(-((fr - fc) / (fc * 0.6)) ** 2)
        y = np.fft.irfft(X * band, n); w = np.exp(-((t - dur * i / (seg - 1)) / (dur / seg)) ** 2); out += y * w
    out *= np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return (out / np.abs(out).max() * vol).astype(np.float32)
def thud(vol=0.8, f=70):
    n = int(0.45 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t * (1 + 0.6 * np.exp(-t / 0.03))) * np.exp(-t / 0.09) + rng.normal(0, 1, n) * np.exp(-t / 0.012) * 0.35
    return (s * vol).astype(np.float32)
def ting(f=2093, vol=0.25):
    n = int(1.4 * SR); t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t / (0.5 / k)) / k for k in (1, 2.76, 5.4))
    return (s * vol).astype(np.float32)
def chirp(vol=0.05):
    n = int(0.16 * SR); t = np.arange(n) / SR
    f = 3800 + 1500 * np.sin(np.pi * t / 0.16) + rng.uniform(-400, 400)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.16) ** 2
    return (s * vol).astype(np.float32)
def brown(dur, vol):
    n = int(dur * SR); x = np.cumsum(rng.normal(0, 1, n)); x -= np.convolve(x, np.ones(4001) / 4001, 'same')
    return (x / np.abs(x).max() * vol).astype(np.float32)

for k, d in [('L02', 0.0), ('L03', -0.1), ('L11', -0.2)]:
    add(sfx, S(k) + d - 0.25, noise_sweep(0.6, 400, 3000, 0.22))
add(sfx, S('L14') + 1.05, noise_sweep(0.35, 2500, 500, 0.2))  # skid to a stop
add(sfx, S('L07') + 0.45, noise_sweep(0.55, 900, 2600, 0.25), pan=-0.3)  # shoe flies
add(sfx, S('L07') + 1.03, thud(0.7, 90)); add(sfx, S('L07') + 1.2, thud(0.25, 120))
for k, d in [('L11', 1.6), ('L12', 0.25), ('L12', 1.4)]: add(sfx, S(k) + d, ting(2093 if d < 1 else 2637, 0.2), pan=0.3)
for d in (1.3, 1.75): add(sfx, S('L14') + d, thud(0.55, 52))   # heartbeat
for d in (0.1, 0.55): add(sfx, S('L16') + d, thud(0.35, 50))
# ambience: dusk street hum + passing motorbikes; morning hum + birds
dusk_end = E('L10') + 0.7
add(amb, 0, brown(dusk_end, 0.05))
for tt in (3.0, 15.5):
    if tt < dusk_end - 3: add(amb, tt, noise_sweep(3.0, 180, 420, 0.05), pan=-0.6)
add(amb, dusk_end, brown(T - dusk_end, 0.035))
tt = S('L11'); k = 0
while tt < T - 1:
    for j in range(rng.integers(2, 5)): add(amb, tt + j * 0.19, chirp(0.035 if tt < S('L14') + 1.2 else 0.022), pan=rng.uniform(-0.8, 0.8))
    tt += rng.uniform(1.2, 2.8)

def save(name, x):
    import wave
    x = np.clip(x, -1, 1); pcm = (x.T * 32767).astype('<i2').tobytes()
    with wave.open(f'{ROOT}/audio/{name}', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm)
save('music.wav', mix); save('sfx.wav', sfx * 0.9); save('amb.wav', amb)
print('ok', round(T, 2), 's')
