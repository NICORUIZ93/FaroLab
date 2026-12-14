# Verifica capítulos de JS/TS: escribe cada archivo de ejemplo, ejecuta el comando de su bloque ```salida
# y compara las líneas importantes de la salida (sin rutas absolutas ni pilas de llamadas).
import re,sys,os,subprocess,json
md,lab=sys.argv[1],os.path.expanduser(sys.argv[2]); os.makedirs(lab,exist_ok=True)
L=open(md).read().split('\n'); i=0; ok=fail=0; tema=''
def clean(t):
    out=[]
    for ln in t.split('\n'):
        ln=re.sub(r'/[\w/.-]*/(ejemplo|main|precios)\.','\\1.',ln)
        if re.match(r'^\s+at ',ln) or 'Node.js v' in ln or not ln.strip() or re.match(r'^\s*\^+\s*$',ln) or '(Use `node --trace' in ln: continue
        out.append(ln.rstrip())
    return out
while i<len(L):
    l=L[i]
    if l.startswith('### Tema'): tema=l[4:40]
    m=re.match(r'^```(\w+)',l)
    if m:
        j=i+1
        while not L[j].startswith('```'): j+=1
        lang=m.group(1); body=L[i+1:j]
        title=next((re.match(r'^`([\w./-]+\.(js|ts|json|mjs))`',L[k].strip()).group(1) for k in range(i-1,max(i-4,-1),-1) if re.match(r'^`([\w./-]+\.(js|ts|json|mjs))`',L[k].strip())),None)
        if lang in('js','ts','json') and title:
            open(os.path.join(lab,title),'w').write('\n'.join(body)+'\n')
        elif lang=='salida':
            # cada línea con $ es un comando; lo que sigue hasta el siguiente $ es su salida esperada
            bloques=[];cur=None
            for b in body:
                if b.startswith('$ '): cur=[b[2:],[]]; bloques.append(cur)
                elif cur: cur[1].append(b)
            for cmd,exp in bloques:
                if not re.match(r'(node|npx tsc)\b',cmd): continue
                r=subprocess.run(cmd,shell=True,cwd=lab,capture_output=True,text=True,timeout=60)
                got=clean(r.stdout+r.stderr); expc=clean('\n'.join(exp))
                miss=[e for e in expc if e.strip() not in '\n'.join(got)]
                good=not miss
                ok+=good; fail+=not good
                print(('OK  ' if good else 'DIF ')+f'L{i+1} {tema} $ {cmd}'+('' if good else f'\n     falta: {miss[:3]}\n     obtenido: {got[:5]}'))
        i=j
    i+=1
print(f'RESUMEN ok={ok} diferencias={fail}')
