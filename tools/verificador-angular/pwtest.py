# Verifica un capítulo E2E: aplica src/, e2e/ y playwright.config.ts, sirve el build en 4200
# y corre cada `$ npx playwright test …` de los bloques salida, comparando nombres y passed/failed.
import re,sys,os,subprocess,time,atexit
md,proj=sys.argv[1],os.path.expanduser(sys.argv[2])
L=open(md).read().split('\n')
def strip(lang,body):
    return [l for l in body if not ((lang=='ts' and re.match(r'^\s*//',l)) or (lang=='html' and re.match(r'^\s*<!--.*-->\s*$',l)))]
tema='';ej='';i=0;ok=fail=0;pend=False;srv=None
env={**os.environ,'PLAYWRIGHT_BROWSERS_PATH':'/opt/pw-browsers'}
def build():
    global srv,pend
    r=subprocess.run('npx ng build --configuration production',shell=True,cwd=proj,capture_output=True,text=True)
    if srv: srv.kill()
    srv=subprocess.Popen(['node','/home/claude/farolab/tools/verificador-angular/spa.mjs',os.path.join(proj,'dist','mi-primera-app','browser'),'4200'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    atexit.register(srv.kill); time.sleep(1); pend=False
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
            t=re.match(r'^`([\w./-]+\.(ts|html|css))`',L[k].strip())
            if t: title=t.group(1);break
        if lang in('ts','html','css') and title and (title.startswith(('src/','e2e/')) or title=='playwright.config.ts'):
            path=os.path.join(proj,title);os.makedirs(os.path.dirname(path) or proj,exist_ok=True)
            open(path,'w').write('\n'.join(strip(lang,body))+'\n')
            if title.startswith('src/'): pend=True
        elif lang=='salida':
            txt='\n'.join(body)
            mc=re.search(r'^\$ (npx playwright test[^\n]*)',txt,re.M)
            if mc:
                if pend or srv is None: build()
                if not os.path.exists(os.path.join(proj,'playwright.config.ts')):
                    mcf=re.search(r'`playwright\.config\.ts`\n\n```ts\n(.*?)\n```','\n'.join(L),re.S)
                    open(os.path.join(proj,'playwright.config.ts'),'w').write(mcf.group(1)+'\n')
                r=subprocess.run(mc.group(1),shell=True,cwd=proj,capture_output=True,text=True,timeout=300,env=env)
                out=re.sub(r'\x1b\[[0-9;]*m','',r.stdout+r.stderr)
                good=True;why=''
                for name in re.findall(r'›\s*(.+?)\s*(?:\(\d|\n|$)',txt):
                    n=re.sub(r'^\S+\.spec\.ts:\d+:\d+ › ','',name).strip()
                    if n and n not in out: good=False;why=f'falta «{n[:50]}»'
                if '1 passed' in txt and 'failed' in out: good=False;why='falló de más'
                if 'failed' in txt and 'failed' not in out: good=False;why='esperaba fallo'
                for frag in re.findall(r"Locator: [^\n]+|Error: [^\n]+",txt):
                    if frag not in out: good=False;why='falta '+frag[:50]
                print(('OK  ' if good else 'DIF ')+f'L{i+1} {tema[:30]} ej{ej} pw '+why)
                if not good: print('\n'.join(x for x in out.splitlines() if '›' in x or 'passed' in x or 'failed' in x or 'Error' in x)[:800])
                ok+=good;fail+=not good
        i=j
    i+=1
print(f'RESUMEN ok={ok} diferencias={fail}')
