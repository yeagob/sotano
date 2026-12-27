import json, os, subprocess, sys
lang, fmt = sys.argv[1:3]
R = os.environ['ROOT']; S = json.load(open('script.json')); L = S['lines'][lang]; F = 'h' if fmt == 'h' else 'v'
W, H = (1920, 1080) if F == 'h' else (1080, 1920)
if not os.path.isdir(F): F = os.environ.get('SRC', 'f')
def dur(f): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
vo = [f'vo/{lang}-{i}.wav' for i in range(8)]; voiced = all(map(os.path.exists, vo))
order = ['gardener', 'mender', 'child', 'elder', 'cartographer', 'listener', 'echo', 'boundary', 'trickster', 'wanderer']
clips = [('opening', 0, 66, -1), ('worm-breach', 0, 96, 0), ('worm-cruise', 0, 84, 1), ('worm-ride', 4, 48, 1), ('worm-steer', 8, 48, 1)]
clips += [('home-' + w, 0, 42, 2 if i < 5 else 3) for i, w in enumerate(order)]
clips += [('lion-attack', 60, 48, 4), ('elephant-shield', 4, 66, 4), ('panda-positive', 4, 72, 4), ('cloud', 0, 72, 5), ('fall', 4, 54, 5), ('bestiary-' + lang, 0, 60, 6), ('bestiary-' + lang, 1, 54, 6), ('closing', 7, 84, 7), ('end', 0, 75, 7)]
CAP = {'worm-breach': 150, 'worm-cruise': 120, 'worm-ride': 60, 'worm-steer': 105, 'lion-attack': 150, 'elephant-shield': 90, 'panda-positive': 90, 'cloud': 100, 'fall': 100}
if voiced:
    for s in range(8):
        need = int((dur(vo[s]) + .45) * 30) + 1; mine = [k for k, c in enumerate(clips) if c[3] == s]
        while sum(clips[k][2] for k in mine) < need:
            free = [k for k in mine if clips[k][1] + clips[k][2] < CAP.get(clips[k][0], 48) or s > 5]
            if not free: print('LONG', s, need / 30, sum(clips[k][2] for k in mine) / 30); break
            for k in free: clips[k] = (*clips[k][:2], clips[k][2] + 1, s)
inp, fl, t, starts, names, shots = [], [], 0, {}, [], []
for k, (n, a, c, s) in enumerate(clips):
    starts.setdefault(s, t); d = c / 30
    if n == 'end':
        inp += ['-loop', '1', '-framerate', '30', '-t', f'{d}', '-i', f"{R}/{'docs/art/img/branding/the-roots-umbral-master.png' if fmt == 'h' else 'public/marketing/header-9x16-en.png'}"]
        fl.append(f"[{k}:v]scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:color=0x0E0B10,fade=t=in:d=0.4,setsar=1,fps=30,format=yuv420p[c{k}]")
    elif n in ('opening', 'closing'):
        inp += ['-loop', '1', '-framerate', '30', '-t', f'{d}', '-i', f"cards/{lang}/video-{fmt}/{a}-{n}.png"]
        fl.append(f"[{k}:v]scale={W*2}:{H*2},zoompan=z='1+.0006*on':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s={W}x{H}:fps=30,fade=t=in:d=0.3,setsar=1,format=yuv420p[c{k}]")
    elif n.startswith('bestiary'):
        inp += ['-loop', '1', '-framerate', '30', '-t', f'{d}', '-i', f"{F}/{n}/{a:04d}.jpg"]
        z = f"zoompan=z='1+.0009*on':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s={W}x{H}:fps=30"
        fl.append(f"[{k}:v]scale={W*2}:{H*2}:force_original_aspect_ratio=increase,crop={W*2}:{H*2},{z},setsar=1,format=yuv420p[c{k}]")
    else:
        inp += ['-framerate', '30', '-start_number', str(a), '-t', f'{d}', '-i', f'{F}/{n}/%04d.jpg']
        fl.append(f'[{k}:v]scale={W}:{H}:flags=lanczos:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,fps=30,format=yuv420p[c{k}]')
    if n.startswith('home-'): names.append((max(0, t - .02), t + d - .02, S['names'][lang][n[5:]]))
    if n == 'panda-positive': shots.append(t)
    t += d
end = t
def T(x, sep='.'): return (f'{int(x//3600)}:{int(x%3600//60):02d}:{x%60:05.2f}' if sep == '.' else f'{int(x//3600):02d}:{int(x%3600//60):02d}:{x%60:06.3f}'.replace('.', ','))
cap = []
for s in range(8):
    e = starts[s] + dur(vo[s]) + .35 if voiced else (starts.get(s + 1, end) - .15)
    if s < 7: cap.append((starts[s] + .1, min(e, starts.get(s + 1, end)), L[s]))
fs, ms, mv, side = (54, 64, 70, 240) if fmt == 'h' else (62, 78, 430, 90)
ass = f"""[Script Info]
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV
Style: C,Inter,{fs},&H00D0E4ED,&H60100B0E,&H60100B0E,-1,3,14,0,2,{side},{side},{mv}
Style: N,Pixelify Sans,{ms},&H004EC1F2,&H40100B0E,&H40100B0E,0,3,12,0,{7 if fmt == 'h' else 8},80,80,{70 if fmt == 'h' else 270}
Style: U,Inter,{34 if fmt == 'h' else 34},&H00D0E4ED,&H60100B0E,&H60100B0E,-1,3,12,0,2,40,40,{34 if fmt == 'h' else 330}
[Events]
Format: Layer,Start,End,Style,Text
"""
ass += ''.join(f'Dialogue: 0,{T(a)},{T(b)},C,{x}\n' for a, b, x in cap)
ass += ''.join(f'Dialogue: 1,{T(a)},{T(b)},N,{x}\n' for a, b, x in names)
ass += f"Dialogue: 0,{T(end - 2.2)},{T(end)},U,{S['tag'][lang]}\n"
open(f'{lang}-{fmt}.ass', 'w').write(ass)
name = f"the-roots-0.6.1-{'youtube-x' if fmt == 'h' else 'shorts'}-{lang}{'' if voiced else '-sin-voz'}"
open(f'out/the-roots-0.6.1-{lang}.srt', 'w').write(''.join(f'{i+1}\n{T(a, ",")} --> {T(b, ",")}\n{x}\n\n' for i, (a, b, x) in enumerate(cap + [(starts[7] + .3, end - .2, L[7])])))
k = len(clips); music = [f'{R}/public/audio/music/weight-of-silence-0{i}.mp3' for i in (2, 3)]
for m in music: inp += ['-i', m]
inp += ['-i', f'{R}/src/audio/assets/intention-positive.mp3']
if voiced:
    for v in vo: inp += ['-i', v]
fl.append(''.join(f'[c{i}]' for i in range(k)) + f"concat=n={k}:v=1:a=0,subtitles={lang}-{fmt}.ass:fontsdir=fonts[v]")
fl.append(f'[{k}:a][{k+1}:a]acrossfade=d=0.25,aresample=48000,volume={.34 if voiced else .8},atrim=0:{end},afade=t=in:d=0.3,afade=t=out:st={end-2}:d=2[m]')
bell = [shots[0] + .15 + i / 2.7 for i in range(5)]
fl.append(f'[{k+2}:a]aresample=48000,asplit=5' + ''.join(f'[b{i}]' for i in range(5)))
fl += [f'[b{i}]adelay={int(x*1000)}:all=1,volume=.45[d{i}]' for i, x in enumerate(bell)]
mix = '[m]' + ''.join(f'[d{i}]' for i in range(5)); n = 6
if voiced:
    for i in range(8): fl.append(f'[{k+3+i}:a]loudnorm=I=-17:TP=-3,aresample=48000,aformat=channel_layouts=stereo,adelay={int((starts[i]+.15)*1000)}:all=1[o{i}]'); mix += f'[o{i}]'; n += 1
fl.append(f'{mix}amix=inputs={n}:normalize=0:duration=first,loudnorm=I=-16:TP=-1.8:LRA=11,aresample=48000[a]')
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', *inp, '-filter_complex', ';'.join(fl), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '19', '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', f'{end:.2f}', f'out/{name}.mp4'])
print(name, round(end, 1), 's', 'voiced' if voiced else 'no voice')
