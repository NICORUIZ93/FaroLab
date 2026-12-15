#!/usr/bin/env python3
"""cap.py <png> <cmd1> <cmd2> ...: ejecuta cada comando en ~/labs/docker/aurora y dibuja la terminal real
(comando con $ y su salida, intercalados). Los comandos que empiezan con '!' se ejecutan sin mostrarse."""
import subprocess, sys, pathlib, os
png, cmds = sys.argv[1], sys.argv[2:]
import os; base = pathlib.Path.home() / f"labs/{os.environ.get('CURSO', 'docker')}/aurora"; base.mkdir(parents=True, exist_ok=True)
txt = []
for c in cmds:
    oculto = c.startswith('!'); c = c.lstrip('!')
    o = subprocess.run(['bash', '-c', c], cwd=base, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True).stdout
    if not oculto: txt.append('$ ' + c); txt.extend(o.rstrip('\n').split('\n') if o.strip() else [])
pathlib.Path('/tmp/cap.txt').write_text('\n'.join(txt) + '\n')
subprocess.run(['node', str(pathlib.Path(__file__).with_name('term.mjs')), '/tmp/cap.txt', png], check=True)
print('\n'.join(txt))
