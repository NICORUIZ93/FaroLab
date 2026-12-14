# Verifica un capítulo de pruebas: aplica los archivos de cada ejemplo y corre ng test,
# comparando pasadas/falladas y los textos clave de cada bloque salida.
import re,sys,os,subprocess
md,proj=sys.argv[1],os.path.expanduser(sys.argv[2])
L=open(md).read().split('\n')
def strip(lang,body):
    return [l for l in body if not (lang=='ts' and re.match(r'^\s*//',l))]
tema=ej='';i=0;ok=fail=0;files=[];
def run(line,txt):
    global ok,fail
    mcmd=re.search(r'^\$ (ng test[^\n]*)',txt,re.M)
    cmd='npx '+(mcmd.group(1) if mcmd else 'ng test --watch=false')
    if '--watch=false' not in cmd: cmd+=' --watch=false'
    r=subprocess.run(cmd+' 2>&1',shell=True,cwd=proj,capture_output=True,text=True,timeout=420)
    out=re.sub(r'\x1b\[[0-9;]*m','',r.stdout+r.stderr)
    # comparar: número de pruebas pasadas/falladas y nombres de pruebas citados
    exp_pass=re.search(r'(\d+) passed',txt); exp_fail=re.search(r'(\d+) failed',txt)
    got_pass=re.search(r'Tests\s+(?:(\d+) failed \| )?(\d+) passed',out) or re.search(r'(\d+) passed',out)
    good=True;why=''
    if exp_fail and ('failed' not in out): good=False;why='esperaba fallo'
    if not exp_fail and 'failed' in out and 'passed' in txt: good=False;why='falló de más'
    for name in re.findall(r'[✓×]\s*(?:src/[\w/.-]+ > )?(.+?)(?:\s+\d+ms)?$',txt,re.M):
        n=name.split(' > ')[-1].strip()
        if n and n not in out: good=False;why=f'falta «{n[:60]}»'
    for code in set(re.findall(r'\b(NG\d{4,5}|TS\d{4})\b',txt)):
        if code not in out: good=False;why='falta '+code
    print(('OK  ' if good else 'DIF ')+f'L{line} {tema[:30]} ej{ej} test '+why)
    if not good:
        print('   --- salida real (resumen):'); print('\n'.join(l for l in out.splitlines() if '✓' in l or '×' in l or 'Tests ' in l or 'ERROR' in l or 'expected' in l)[:1500])
    ok+=good;fail+=not good
while i<len(L):
    l=L[i]
    if l.startswith('### Tema'): tema=l[4:60]
    m=re.match(r'^\*\*Ejemplo (\d+)',l)
    if m: ej=m.group(1)
    mb=re.match(r'^```(\w+)',l)
    if mb:
        j=i+1
        while not L[j].startswith('```'): j+=1
        lang=mb.group(1);body=L[i+1:j]
        title=''
        for k in range(i-1,max(i-4,-1),-1):
            t=re.match(r'^`([^`]+\.(ts|html|css))`',L[k].strip())
            if t: title=t.group(1);break
        if lang in('ts','html','css') and title and 'src/' in title:
            path=os.path.join(proj,title);os.makedirs(os.path.dirname(path),exist_ok=True)
            open(path,'w').write('\n'.join(strip(lang,body))+'\n')
        elif lang=='salida' and ('ng test' in '\n'.join(body) or 'vitest' in '\n'.join(body).lower() or re.search(r'passed|failed',' '.join(body))):
            run(i+1,'\n'.join(body))
        i=j
    i+=1
print(f'RESUMEN ok={ok} diferencias={fail}')
