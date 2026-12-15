# Verifica el capítulo de Angular Native: aplica los src/app/*.ts y corre cada comando de los bloques salida.
import re,sys,os,subprocess
md,proj=sys.argv[1],os.path.expanduser(sys.argv[2])
L=open(md).read().split('\n')
tema=ej='';i=0;ok=fail=0
def run(line,txt):
    global ok,fail
    cmds=re.findall(r'^\$ ((?:npx vitest|npm test|npm run typecheck)[^\n]*)',txt,re.M)
    if not cmds: return
    out=''
    for c in cmds:
        r=subprocess.run(c,shell=True,cwd=proj,capture_output=True,text=True,timeout=420)
        out+=re.sub(r'\x1b\[[0-9;]*m','',r.stdout+r.stderr)
    out=out.replace(proj,'~/mi-app')
    good=True;why=''
    if re.search(r'\bfailed\b',txt) and 'failed' not in out: good=False;why='esperaba fallo'
    if 'passed' in txt and 'failed' not in txt and 'failed' in out: good=False;why='falló de más'
    for name in re.findall(r'[✓×]\s*(?:\S+\.test\.ts > )?(.+?)(?:\s+\d+ms)?$',txt,re.M):
        n=name.split(' > ')[-1].strip()
        if n and n not in out: good=False;why=f'falta «{n[:60]}»'
    for code in set(re.findall(r'\b(NG\d{4,5}|TS\d{4})\b',txt)):
        if code not in out: good=False;why='falta '+code
    for frag in re.findall(r'(?:Error|AssertionError|expected)[^\n]{10,110}',txt):
        if frag.strip()[:70] not in out: good=False;why='falta '+frag[:50]
    print(('OK  ' if good else 'DIF ')+f'L{line} {tema[:30]} ej{ej} '+why)
    if not good: print('\n'.join(x for x in out.splitlines() if '✓' in x or '×' in x or 'Error' in x or 'Tests' in x or 'expected' in x)[:900])
    ok+=good;fail+=not good
while i<len(L):
    l=L[i]
    if l.startswith('### Tema'): tema=l[4:60]
    m=re.match(r'^\*\*Ejemplo (\d+)',l)
    if m: ej=m.group(1)
    for mdel in re.finditer(r'[Bb]orra `(src/[\w./-]+\.ts)`',l):
        try: os.remove(os.path.join(proj,mdel.group(1)))
        except FileNotFoundError: pass
    mb=re.match(r'^```(\w+)',l)
    if mb:
        j=i+1
        while not L[j].startswith('```'): j+=1
        lang=mb.group(1);body=L[i+1:j]
        title=''
        for k in range(i-1,max(i-4,-1),-1):
            t=re.match(r'^`(src/[\w./-]+\.(ts|css))`',L[k].strip())
            if t: title=t.group(1);break
        if lang in('ts','css') and title:
            path=os.path.join(proj,title);os.makedirs(os.path.dirname(path),exist_ok=True)
            body=[x for x in body if not re.match(r'^\s*//',x)]
            open(path,'w').write('\n'.join(body)+'\n')
        elif lang=='salida': run(i+1,'\n'.join(body))
        i=j
    i+=1
print(f'RESUMEN ok={ok} diferencias={fail}')
