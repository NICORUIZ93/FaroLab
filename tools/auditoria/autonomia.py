#!/usr/bin/env python3
"""Audita la autonomía de los cursos: un estudiante debe poder empezar cualquier curso desde cero.
Marca (1) dependencias de OTRO curso (proyectos, carpetas o imágenes hechos allá) y (2) capítulos que
usan trabajo de un capítulo anterior sin bloque «Punto de partida». Uso: autonomia.py [--md salida.md]"""
import re, sys, pathlib
raiz = pathlib.Path(__file__).resolve().parents[2] / 'web/public/content'
CURSOS = r'(docker|java|spring boot|spring|angular|kubernetes|linux|sql|git|python|flutter|cloud|clean code)'
OTRO = re.compile(rf'(construiste|creaste|hiciste|armaste|del curso anterior|carpeta [`\w-]+ del curso|del curso de {CURSOS}|en el curso de {CURSOS} (construiste|creaste|hiciste))', re.I)
PREVIO = re.compile(r'(ya tienes|ya creaste|ya construiste|del capítulo \d+|del módulo \d+|capítulo anterior|módulo anterior|como en el capítulo \d+ dejaste|que dejaste)', re.I)
filas = []
for curso in sorted(p for p in raiz.iterdir() if p.is_dir()):
    mods = sorted(curso.glob('modulo-*.md'), key=lambda p: int(re.search(r'\d+', p.stem).group()))
    if not mods: continue
    for m in mods:
        txt = m.read_text(); n = int(re.search(r'\d+', m.stem).group())
        otro = [l.strip()[:140] for l in txt.split('\n') if OTRO.search(l) and re.search(r'curso', l, re.I)]
        previo = [l.strip()[:140] for l in txt.split('\n') if PREVIO.search(l)] if n > 0 else []
        tiene_pp = bool(re.search(r'Punto de partida', txt))
        if otro: filas.append((curso.name, n, 'OTRO CURSO', otro[0]))
        if previo and not tiene_pp: filas.append((curso.name, n, 'sin punto de partida', previo[0]))
out = ['# Auditoría de autonomía de los cursos', '', f'{len(filas)} hallazgos.', '',
       '| Curso | Cap. | Tipo | Ejemplo |', '|---|---|---|---|']
out += [f'| {c} | {n} | {t} | {e.replace("|", "/")} |' for c, n, t, e in filas]
res = '\n'.join(out) + '\n'
if '--md' in sys.argv: pathlib.Path(sys.argv[sys.argv.index('--md') + 1]).write_text(res)
from collections import Counter
for (c, t), k in sorted(Counter((c, t) for c, _, t, _ in filas).items()): print(f'{c:24} {t:22} {k}')
