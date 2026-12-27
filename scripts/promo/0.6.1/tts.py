import json, os, sys, time
from pathlib import Path
key = os.environ.get('GEMINI_API_KEY') or sys.exit('GEMINI_API_KEY is not set')
sys.path.insert(0, os.environ['ROOT'] + '/scripts/meditation-voice')
import gemini
gemini.STYLE = 'A deep, low, warm female voice, close and calm, with quiet wonder. Trailer narration at a natural pace, clear, never shouting.'
os.makedirs('vo', exist_ok=True)
for lang, lines in json.load(open('script.json'))['lines'].items():
    for i, line in enumerate(lines):
        out = Path(f'vo/{lang}-{i}.wav')
        if not out.exists():
            out.write_bytes(gemini.request_audio(line, 'Gacrux', key)); print(out, flush=True); time.sleep(1)
