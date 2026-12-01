"""Light, curious pizzicato loop (original) for story Shorts. python music_pluck.py seconds out.wav"""
import sys, wave, numpy as np
dur = float(sys.argv[1]); out = sys.argv[2]; sr = 48000
bpm = 104; beat = 60 / bpm
n = int(dur * sr); mix = np.zeros(n)
def note(f, t0, length, amp, decay):
    i0 = int(t0 * sr); L = int(length * sr)
    if i0 >= n: return
    L = min(L, n - i0); t = np.arange(L) / sr
    env = np.exp(-t * decay) * np.minimum(1, t / 0.004)
    w = np.sin(2*np.pi*f*t) + 0.35*np.sin(2*np.pi*2*f*t) + 0.12*np.sin(2*np.pi*3*f*t)
    mix[i0:i0+L] += amp * env * w
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
# I - vi - IV - V in D major, a skipping pluck pattern
chords = [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]]
bass = [38, 35, 31, 33]
pattern = [0, 2, 1, 2, 0, 2, 1, 2]
t = 0.0; bar = 0
while t < dur:
    ch = chords[bar % 4]
    note(hz(bass[bar % 4]), t, beat * 2, 0.32, 3.0); note(hz(bass[bar % 4]), t + beat * 2, beat * 2, 0.26, 3.0)
    for k, idx in enumerate(pattern):
        m = ch[idx] + (12 if (bar % 8 >= 4 and k % 4 == 3) else 0)
        note(hz(m), t + k * beat / 2, beat, 0.16 if k % 2 == 0 else 0.11, 7.5)
    if bar % 2 == 1:  # little melodic answer
        for k, m in enumerate([ch[2] + 12, ch[1] + 12, ch[0] + 12]):
            note(hz(m), t + beat * 2.5 + k * beat / 2, beat, 0.07, 6)
    t += beat * 4; bar += 1
fade = int(1.5 * sr); mix[-fade:] *= np.linspace(1, 0, fade)
mix = mix / np.max(np.abs(mix)) * 0.6
with wave.open(out, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok", out)
