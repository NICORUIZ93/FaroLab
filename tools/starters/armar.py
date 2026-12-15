#!/usr/bin/env python3
"""armar.py <curso> <desde> <hasta> <carpeta>: aplica, en orden, cada archivo completo que muestran los
capítulos <desde>..<hasta> del curso (línea `ruta` antes del bloque de código; gana la última versión).
Sirve para generar el proyecto de partida («Punto de partida») de un capítulo o de otro curso."""
import re, sys, pathlib
curso, desde, hasta, destino = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), pathlib.Path(sys.argv[4])
raiz = pathlib.Path(__file__).resolve().parents[2] / 'web/public/content' / curso
RUTA = re.compile(r'^`([\w./-]+\.[\w]+|[\w./-]*(?:Dockerfile|gradlew)[\w.-]*)`(?:\s*<!--.*-->)?\s*$')
escritos = {}; borrados = []
for n in range(desde, hasta + 1):
    lineas = (raiz / f'modulo-{n}.md').read_text().split('\n'); i = 0
    while i < len(lineas):
        m = RUTA.match(lineas[i].strip())
        borrado = re.search(r'\b(?:Borra|Se borra|borra)\s+`([\w./-]+\.\w+)`', lineas[i])
        if borrado:  # la lección pide borrar un archivo: se quita de lo aplicado hasta ahora
            for r in [r for r in escritos if r == borrado.group(1) or r.endswith('/' + borrado.group(1))]:
                del escritos[r]; borrados.append((n, r))
        if m and not m.group(1).startswith(('http', '/')):
            j = i + 1
            while j < len(lineas) and not lineas[j].strip(): j += 1
            if j < len(lineas) and re.match(r'^```\w+\s*$', lineas[j]):
                k = j + 1
                while k < len(lineas) and lineas[k] != '```': k += 1
                escritos[m.group(1)] = ('\n'.join(lineas[j + 1:k]) + '\n', n)
                i = k
        i += 1
for ruta, (codigo, n) in escritos.items():
    p = destino / ruta; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(codigo)
for n, r in borrados: print(f'  cap. {n:>2}  borrado: {r}')
print(f'{len(escritos)} archivos aplicados en {destino}')
for ruta, (_, n) in sorted(escritos.items()): print(f'  cap. {n:>2}  {ruta}')
