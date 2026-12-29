#!/usr/bin/env python3
"""Build Nosepilot-style image prompts and, optionally, generate through the Codex CLI.

  nosepilot.py prompt  <layout> "<subject>" [--refs N] [--orientation O] [--palette TEXT] [--json]
  nosepilot.py chatgpt <layout> "<subject>" [same options]      copy-paste block for ChatGPT
  nosepilot.py gen     <layout> "<subject>" --out FILE.png [same options]

layout: page | spot | black.  --refs N uses the first N of the layout's refs (default 1).  --orientation portrait|landscape|square
(default portrait).  --palette replaces the layout's palette sentence.
--noses mixed|huge: mixed (default) gives small, medium and large noses; huge is the full caricature.
--style FILE swaps in another style block (tuning runs only).
--char FILE attaches a character reference (e.g. a photo of the character); repeatable.
`gen` runs `codex exec` with the reference images attached and copies the tool's PNG,
unchanged, to --out. It takes about a minute per image.
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def build(layout, subject, refs=1, orientation='portrait', palette=None, style_file=None, chars=(), noses='mixed'):
    with open(os.path.join(SKILL, 'style.json')) as f:
        cfg = json.load(f)
    if style_file:  # test a different style block; layouts and refs still come from style.json
        with open(style_file) as f:
            cfg['style'] = json.load(f)['style']
    if layout not in cfg['layouts']:
        sys.exit(f"layout must be one of: {', '.join(cfg['layouts'])}")
    lay = cfg['layouts'][layout]
    style = cfg['style'].replace('{noses}', cfg['noses'][noses])
    text = lay['text']
    if palette:
        pal = palette.rstrip('.')
        text = re.sub(r'Palette: [^.]*\.|Each panel is one color family only: [^.]*\.', f'Palette: {pal}.', text, count=1)
        text = re.sub(r'(\d to \d tones of one hue): [^.]*\.', rf'\1, from this palette: {pal}.', text, count=1)
    ref_paths = [os.path.join(SKILL, p) for p in lay['refs'][:max(0, refs)]]
    prompt = f"{text} Subject: {subject.rstrip('.')}. {style} {orientation.capitalize()} orientation."
    if ref_paths:
        sentence = cfg['ref_sentence']
        if chars:
            k = len(ref_paths)
            sentence = sentence.replace('Use the attached image(s)', 'Use the first attached image' if k == 1 else f'Use the first {k} attached images')
        prompt += ' ' + sentence
        if noses != 'huge':
            prompt += ' ' + cfg['nose_sentence']
    if chars:
        n = len(chars)
        prompt += (" The last attached image shows" if n == 1 else f" The last {n} attached images show") + (" what the characters look like: "
                   "keep their costumes, colors and features, but draw them in the style described above, not as a photo or a toy. "
                   "Copy no text or logos from them.")
        ref_paths += [os.path.abspath(c) for c in chars]
    return prompt, ref_paths


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('mode', choices=['prompt', 'chatgpt', 'gen'])
    ap.add_argument('layout')
    ap.add_argument('subject')
    ap.add_argument('--refs', type=int, default=1)
    ap.add_argument('--orientation', default='portrait', choices=['portrait', 'landscape', 'square'])
    ap.add_argument('--palette')
    ap.add_argument('--noses', default='mixed', choices=['mixed', 'huge'])
    ap.add_argument('--out')
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--char', action='append', default=[], help='character reference image (repeatable), attached after the style refs')
    ap.add_argument('--style', help='JSON file whose "style" replaces the style block (for tuning runs)')
    a = ap.parse_args()
    prompt, refs = build(a.layout, a.subject, a.refs, a.orientation, a.palette, a.style, a.char, a.noses)

    if a.mode == 'prompt':
        print(json.dumps({'prompt': prompt, 'refs': refs}, indent=2) if a.json else prompt)
        return
    if a.mode == 'chatgpt':
        print('Paste into ChatGPT (image generation).')
        if refs:
            print('Attach these reference images first:')
            for r in refs:
                print(f'  {r}')
        print('\n----- prompt -----\n' + prompt + '\n------------------')
        return

    if not a.out:
        sys.exit('gen needs --out FILE.png')
    if not shutil.which('codex'):
        sys.exit('codex CLI not found; use the chatgpt mode instead')
    out = os.path.abspath(a.out)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with tempfile.TemporaryDirectory() as work:
        instr = ('Use your image generation tool to make exactly one image from the prompt below'
                 + (', with the attached images as references' if refs else '')
                 + '. Then copy the generated PNG, unchanged, to ./out.png in the current directory. '
                 'Do not resize, crop, pad or edit it. Reply with only the source path and the final size.'
                 f'\n\nPROMPT:\n{prompt}\n')
        cmd = ['codex', 'exec', '--skip-git-repo-check', '-s', 'workspace-write', '-C', work]
        for r in refs:
            cmd += ['-i', r]
        cmd.append('-')  # prompt on stdin: -i takes several values and would swallow a positional prompt
        p = subprocess.run(cmd, input=instr, text=True, capture_output=True)
        made = os.path.join(work, 'out.png')
        if p.returncode != 0 or not os.path.exists(made):
            sys.stderr.write(p.stdout[-2000:] + p.stderr[-2000:])
            sys.exit('codex exec did not produce an image')
        shutil.copyfile(made, out)
    with open(out + '.json', 'w') as f:
        json.dump({'layout': a.layout, 'subject': a.subject, 'refs': refs, 'orientation': a.orientation,
                   'palette': a.palette, 'noses': a.noses, 'prompt': prompt, 'engine': 'codex exec image_gen'}, f, indent=2)
    print(out)


if __name__ == '__main__':
    main()
