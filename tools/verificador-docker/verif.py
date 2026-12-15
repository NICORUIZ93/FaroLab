#!/usr/bin/env python3
"""Ejecuta de verdad cada ejemplo de un capítulo de Docker y compara con sus bloques ```salida.

Uso: verif.py <modulo.md> [--fill] [--tema N]
- Los archivos se declaran con una línea `ruta/archivo` (o **Archivo `ruta`:**) justo antes del bloque de código.
- Cada ```bash se ejecuta línea a línea (con cd y variables persistentes) en ~/labs/docker/<carpeta>.
- --fill reemplaza cada ```salida que diga PENDIENTE por la salida real.
"""
import os, re, subprocess, sys, time, pathlib

FENCE = re.compile(r'^```(\w*)\s*$')

def bloques(md):
    lines = md.split('\n'); out = []; i = 0; tema = 0
    while i < len(lines):
        if lines[i].startswith('### Tema '):
            tema = int(re.match(r'### Tema (\d+)', lines[i]).group(1))
        m = FENCE.match(lines[i])
        if m and m.group(1):
            lang = m.group(1); j = i + 1
            while j < len(lines) and lines[j] != '```': j += 1
            prev = next((lines[k] for k in range(i - 1, max(i - 4, -1), -1) if lines[k].strip()), '')
            out.append(dict(lang=lang, start=i, end=j, code='\n'.join(lines[i + 1:j]), prev=prev, tema=tema))
            i = j + 1; continue
        i += 1
    return out

def nombre_archivo(prev):
    m = re.match(r'^(?:\*\*Archivo )?`([^`\s]+)`:?\*{0,2}:?\s*$', prev.strip())
    return m.group(1) if m else None

class Shell:
    def __init__(self, cwd):
        self.dir = pathlib.Path('/tmp/vdock'); self.dir.mkdir(exist_ok=True)
        self.cwd = cwd; (self.dir / 'env').write_text('')
    def run(self, cmd, timeout=240):
        script = f'''source {self.dir}/env 2>/dev/null; cd "{self.cwd}"
{cmd}
__rc=$?; pwd > {self.dir}/cwd; for __v in $(compgen -v | grep -E '^[a-z][a-z0-9_]*$'); do declare -p $__v; done > {self.dir}/env 2>/dev/null; export -p | grep -v -E ' (BASHOPTS|BASH_VERSINFO|EUID|PPID|SHELLOPTS|UID|_)=' >> {self.dir}/env; exit $__rc'''
        try:
            p = subprocess.run(['bash', '-c', script], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors='replace', timeout=timeout, stdin=subprocess.DEVNULL,
                               env=dict(os.environ, GIT_CONFIG_COUNT='1', GIT_CONFIG_KEY_0='push.negotiate', GIT_CONFIG_VALUE_0='false'))  # git como en una máquina recién instalada (sin la config del proxy de este entorno)
            out = p.stdout
        except subprocess.TimeoutExpired as e:
            out = (e.stdout or b'').decode() if isinstance(e.stdout, bytes) else (e.stdout or '')
            out += '\n[TIMEOUT]'
        try: self.cwd = (self.dir / 'cwd').read_text().strip() or self.cwd
        except Exception: pass
        return out

def comandos(code):
    cmds, buf, delim = [], '', None
    for l in code.split('\n'):
        if not buf and (not l.strip() or l.strip().startswith('#')): continue
        buf += l + '\n'
        if delim:
            if l.strip() == delim: delim = None
            else: continue
        else:
            hd = re.search(r"<<-?\s*['\"]?(\w+)['\"]?", l)
            if hd: delim = hd.group(1); continue
        if l.endswith('\\') or buf.count("'") % 2: continue
        cmds.append(buf); buf = ''
    if buf: cmds.append(buf)
    return cmds

VOL = [
    (re.compile(r'^#\d+ '), '#N '),
    (re.compile(r'\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b'), '<UUID>'),
    # Kubernetes: sufijos aleatorios de Pods (Deployment: -<hash RS>-<5>, Job/DaemonSet: -<5>) y edades (84s, 4m39s, 2d3h)
    (re.compile(r'-[bcdfghjklmnpqrstvwxz2-9]{8,10}-[bcdfghjklmnpqrstvwxz2-9]{5}\b'), '-<RS>-<POD>'),
    (re.compile(r'(?<=[a-z0-9])-[bcdfghjklmnpqrstvwxz2-9]{5}\b'), '-<POD>'),
    (re.compile(r'\b\d+[smhd](\d+[smh])?\b'), '<EDAD>'),
    (re.compile(r'sha256:[0-9a-f]{12,64}'), '<SHA>'),
    (re.compile(r'sha-[0-9a-f]{7}\b'), 'sha-<GIT>'), (re.compile(r'v\d+\.\d+\.\d+-\d+-g[0-9a-f]{7}'), 'v<DESC>'),
    (re.compile(r'\b[0-9a-f]{64}\b'), '<ID>'), (re.compile(r'\b[0-9a-f]{12}\b'), '<ID>'),
    (re.compile(r'\b\d+(\.\d+)?\s?(seconds?|minutes?|hours?|days?|ms|s)\b( ago)?'), '<T>'),
    (re.compile(r'About (a|an) (minute|hour)( ago)?|Less than a second( ago)?'), '<T>'),
    (re.compile(r'\d{4}-\d\d-\d\dT[\d:.]+Z?'), '<FECHA>'),
    (re.compile(r'\b\d+(\.\d+)?\s?(kB|MB|GB|B|KiB|MiB|GiB)\b'), '<TAM>'),
    (re.compile(r'\b(172|10)\.\d+\.\d+\.\d+\b'), '<IP>'),
    (re.compile(r'\[\d+/\w+/\d{4}:[\d:]+ [+-]\d{4}\]'), '<FECHA>'),
    (re.compile(r'\d{4}/\d\d/\d\d \d\d:\d\d:\d\d'), '<FECHA>'), (re.compile(r'\b\d+#\d+'), '<N#N>'),
    (re.compile(r'\b\d\d:\d\d:\d\d\b'), '<HORA>'), (re.compile(r'^\d{2,}(?=\s)'), '<PID>'),
    (re.compile(r'@if\d+'), '@ifN'), (re.compile(r'\b[A-Z][a-z]{2} +\d+ \d\d:\d\d\b'), '<FECHA>'),
    (re.compile(r'\s+'), ' '),
]
def norm(s):
    for r, t in VOL: s = r.sub(t, s)
    return s.strip()

IGNORAR = []
QUITAR = []  # líneas que se descartan de la salida real (ruido del entorno, p. ej. «Picked up JAVA_TOOL_OPTIONS»)
def compara(esperado, real):
    reales = [norm(l) for l in real.split('\n') if l.strip()]
    pos = 0; faltan = []
    for l in esperado.split('\n'):
        if not l.strip() or l.strip() in ('...', '…') or any(x in l for x in IGNORAR): continue
        n = norm(l)
        ok = lambda j: reales[j] == n or (len(n) > 25 and n in reales[j])
        k = next((j for j in range(pos, len(reales)) if ok(j)), None)
        if k is None and any(ok(j) for j in range(len(reales))): continue  # mismo contenido, otro orden (stdout/stderr)
        if k is None: faltan.append(l)
        else: pos = k + 1
    return faltan

def sello(md):
    """Huella de lo ejecutable (bloques de código y salidas): cambiar la prosa no obliga a verificar de nuevo."""
    import hashlib
    return hashlib.sha256('\n'.join(b['lang'] + b['prev'] + b['code'] for b in bloques(md)).encode()).hexdigest()

def main():
    if '--sello' in sys.argv:
        print(sello(pathlib.Path(sys.argv[1]).read_text())); return
    md_path = pathlib.Path(sys.argv[1]); fill = '--fill' in sys.argv
    solo = int(sys.argv[sys.argv.index('--tema') + 1]) if '--tema' in sys.argv else None
    md = md_path.read_text(); bl = bloques(md)
    mod = re.search(r'modulo-(\d+)', md_path.name).group(1)
    curso = md_path.resolve().parent.name  # docker, kubernetes…
    base = pathlib.Path.home() / f'labs/{curso}/aurora'
    subprocess.run(['bash', '-c', f'docker rm -f $(docker ps -aq --filter label=farolab.limpiar) 2>/dev/null; rm -rf {base}; mkdir -p {base}'])
    import json; cfg = json.load(open(pathlib.Path(__file__).with_name('config.json' if curso == 'docker' else f'config-{curso}.json'))).get(str(int(mod)), {})
    aqui = str(pathlib.Path(__file__).resolve().parent)  # la config usa <AQUI> para esta carpeta: sirve en cualquier máquina
    IGNORAR.extend(cfg.get('ignorar', [])); QUITAR.extend(cfg.get('quitar', [])); subprocess.run(['bash', '-c', cfg.get('antes', 'true').replace('<AQUI>', aqui)])
    sh = Shell(str(base)); fallos = 0; reemplazos = []
    ultimo = None
    for b in bl:
        if solo and b['tema'] != solo: continue
        if b['lang'] == 'salida' and ultimo is not None:
            if 'PENDIENTE' in b['code'] or '--refill' in sys.argv:
                reemplazos.append((b, ultimo.rstrip('\n')))
            else:
                falt = compara(b['code'], ultimo)
                if falt:
                    fallos += 1
                    print(f'✗ Tema {b["tema"]} línea {b["start"]+1}: faltan {len(falt)} líneas, p. ej. {falt[:3]}')
                    print('  REAL:\n    ' + '\n    '.join(ultimo.split('\n')[:40]))
                else: print(f'✓ Tema {b["tema"]} línea {b["start"]+1}')
            ultimo = None; continue
        if b['lang'] in ('bash', 'sh') and not nombre_archivo(b['prev']):
            salida = ''
            for c in comandos(b['code']):
                o = sh.run(c, timeout=900 if re.search(r"helm (install|upgrade)", c) else 240)
                if QUITAR: o = ''.join(l for l in o.splitlines(True) if not any(q in l for q in QUITAR))
                salida += o if o.endswith('\n') or not o else o + '\n'
                if re.search(r'docker (run|start|restart)\b.*\s-d\b|compose .*up\b.*-d', c): time.sleep(1.5)
            ultimo = salida; continue
        nom = nombre_archivo(b['prev'])
        if nom:
            p = base / nom; p.parent.mkdir(parents=True, exist_ok=True)  # rutas desde la carpeta del curso
            p.write_text(b['code'] + '\n')
    if reemplazos:
        lines = md.split('\n')
        for b, txt in sorted(reemplazos, key=lambda x: -x[0]['start']):
            lines[b['start'] + 1:b['end']] = txt.split('\n')
        md_path.write_text('\n'.join(lines)); md = md_path.read_text(); print(f'rellenadas {len(reemplazos)} salidas')
    print('FALLOS:', fallos)
    if not fallos:  # sello: ship.sh no repite la verificación si el capítulo no cambió desde aquí
        (pathlib.Path('/tmp/vdock') / ('ok-' + sello(md))).write_text('')
    sys.exit(1 if fallos else 0)

if __name__ == '__main__': main()
