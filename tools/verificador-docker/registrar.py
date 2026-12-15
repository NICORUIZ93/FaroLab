#!/usr/bin/env python3
"""registrar.py <archivo codigo-vivo .ts>: registra cada `export const DKxx_NOMBRE: LiveCodeConfig`
como animación 'dkxx-nombre' en animation-names.ts y animations.ts (idempotente)."""
import re, sys, pathlib
web = pathlib.Path(__file__).resolve().parents[2] / 'web/src/app/animations'
ts = pathlib.Path(sys.argv[1]); src = ts.read_text(); mod = ts.stem
items = re.findall(r"export const (\w+): LiveCodeConfig = \{\s*title: '((?:[^'\\]|\\.)*)'", src)
names = (web / 'animation-names.ts').read_text(); anim = (web / 'animations.ts').read_text()
consts = []
for const, title in items:
    key = const.lower().replace('_', '-'); consts.append(const)
    if f"'{key}':" not in names:
        names = names.replace("\n};", f"\n  '{key}': '{title}',\n}};", 1) if names.count('\n};') == 1 else re.sub(r"\n\};(?![\s\S]*\n\};)", f"\n  '{key}': '{title}',\n}};", names)
    entry = f"  '{key}': {{ title: ANIMATION_TITLES['{key}'], component: CodigoVivoComponent, inputs: {{ config: {const} }} }},"
    if f"'{key}': {{" not in anim:
        i = anim.index('\n};', anim.index('export const ANIMATIONS'))
        anim = anim[:i] + '\n' + entry + anim[i:]
imp = f"import {{ {', '.join(sorted(consts))} }} from './codigo-vivo/{mod}';"
anim = re.sub(rf"import \{{[^}}]*\}} from './codigo-vivo/{mod}';\n", '', anim)
last = [m.end() for m in re.finditer(r"^import .*;\n", anim, re.M)][-1]
anim = anim[:last] + imp + '\n' + anim[last:]
(web / 'animation-names.ts').write_text(names); (web / 'animations.ts').write_text(anim)
print('registradas:', [c.lower().replace('_', '-') for c in consts])
