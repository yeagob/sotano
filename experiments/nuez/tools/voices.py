import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE.parent.parent / 'scripts' / 'meditation-voice'))
import gemini

WHO = {
    'nuez': ('Sulafat', 'An ageless, serene presence, neither child nor old: a warm, low, calm adult voice, very close to the microphone, unhurried and sincere, like a friend guiding a quiet breath. Understated, never sugary, never theatrical. Where the text is a single word, let it last like the breath it names.'),
    'big': ('Algenib', 'A huge, gentle, mossy stone giant who has been alone for a very long time and has just been comforted: a very deep, slow, soft, slightly shy voice, moved, almost a whisper.'),
    'tree': ('Gacrux', 'An ancient tree waking from a long sleep: a deep, slow, resonant, dignified voice, full of breath, calm and kind.'),
}
ACCENT = {'es': 'Speak in Castilian Spanish from Spain. ', 'en': ''}


def one(job):
    lang, name, line = job
    out = HERE / 'public' / 'voice' / lang / f'{name}.mp3'
    if out.exists() and '--force' not in sys.argv:
        return f'{lang} {name} kept'
    voice, style = WHO[line['who']]
    wav = ask(line[lang], voice, ACCENT[lang] + style)
    with tempfile.TemporaryDirectory() as tmp:
        raw = Path(tmp) / 'a.wav'
        raw.write_bytes(wav)
        trim = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.08,loudnorm=I=-18:TP=-2:LRA=9'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(raw), '-af', trim, '-ac', '1', '-ar', '44100', '-b:a', '64k', str(out)], check=True)
    return f'{lang} {name} {gemini.duration(out):.1f}s'


def ask(text, voice, style):
    body = {
        'model': gemini.MODEL,
        'input': [{'type': 'user_input', 'content': [{'type': 'text', 'text': text, 'annotations': [{'type': 'speech_metadata', 'style': style}]}]}],
        'response_format': {'type': 'audio'},
        'generation_config': {'speech_config': [{'voice': voice}]},
    }
    for attempt in range(5):
        req = urllib.request.Request(gemini.ENDPOINT, data=json.dumps(body).encode(), method='POST', headers={'Content-Type': 'application/json', 'x-goog-api-key': os.environ['GEMINI_API_KEY']})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return gemini.audio_from(json.loads(r.read()))
        except Exception as e:
            if attempt == 4:
                raise
            time.sleep(4 * 2 ** attempt)


lines = json.loads((HERE / 'src' / 'lines.json').read_text())
only = [a for a in sys.argv[1:] if not a.startswith('--')]
jobs = [(lang, name, line) for name, line in lines.items() for lang in ('es', 'en') if not only or name in only]
with ThreadPoolExecutor(2) as pool:
    running = [(job, pool.submit(one, job)) for job in jobs]
    for job, task in running:
        try:
            print(task.result(), flush=True)
        except Exception as e:
            print(job[0], job[1], 'FAILED', str(e)[:200], flush=True)
