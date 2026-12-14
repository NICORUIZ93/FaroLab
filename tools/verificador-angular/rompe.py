# Aplica los archivos de un tema hasta el ejemplo indicado, cambia un texto en un archivo, compila y muestra
# los errores del build y el texto de la página (con acciones opcionales).
# uso: rompe.py md proj tema ej archivo 'viejo' 'nuevo' ['acciones json'] ['expr js']
import re,sys,os,subprocess,json
md,proj,tema,ej,arch,old,new=sys.argv[1:8]; acc=sys.argv[8] if len(sys.argv)>8 else '[]'; expr=sys.argv[9] if len(sys.argv)>9 else ''
proj=os.path.expanduser(proj); L=open(md).read().split('\n')
t=e='';i=0
def strip(lang,body):
    return [l for l in body if not ((lang in('ts','js') and re.match(r'^\s*//',l)) or (lang=='html' and re.match(r'^\s*<!--.*-->\s*$',l)) or (lang=='css' and re.match(r'^\s*/\*.*\*/\s*$',l)))]
while i<len(L):
    l=L[i]; m=re.match(r'^### Tema (\d+)',l)
    if m: t=m.group(1); e='0'
    m=re.match(r'^\*\*Ejemplo (\d+)',l)
    if m: e=m.group(1)
    mb=re.match(r'^```(ts|html|css)\b',l)
    if mb:
        j=i+1
        while not L[j].startswith('```'): j+=1
        title=next((re.match(r'^`([^`]+\.(ts|html|css))`',L[k].strip()).group(1) for k in range(i-1,max(i-4,-1),-1) if re.match(r'^`([^`]+\.(ts|html|css))`',L[k].strip())),None)
        if title and t==tema and int(e)<=int(ej) and 'src/' in title:
            p=os.path.join(proj,title); os.makedirs(os.path.dirname(p),exist_ok=True)
            open(p,'w').write('\n'.join(strip(mb.group(1),L[i+1:j]))+'\n')
        i=j
    i+=1
fp=os.path.join(proj,arch); c=open(fp).read()
orig=c
if old: assert old in c, f'no está {old!r} en {arch}'; c=c.replace(old,new,1); open(fp,'w').write(c)
import atexit; atexit.register(lambda: open(fp,'w').write(orig))
r=subprocess.run('npx ng build --configuration '+os.environ.get('CONF','development'),shell=True,cwd=proj,capture_output=True,text=True)
out=re.sub(r'\x1b\[[0-9;]*m','',r.stdout+r.stderr)
print('BUILD:', ' / '.join(l.strip() for l in out.splitlines() if 'ERROR' in l or 'WARNING' in l)[:500] or 'sin errores')
if r.returncode==0:
    subprocess.run('pkill -f "node .*spa[.]mjs"',shell=True); 
    srv=subprocess.Popen(['node','/home/claude/farolab/tools/verificador-angular/spa.mjs',os.path.join(proj,'dist','mi-primera-app','browser'),'4301'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    import time; time.sleep(0.8)
    o=subprocess.run(['node','/home/claude/farolab/tools/verificador-angular/act.mjs','http://localhost:4301'+os.environ.get('RUTA','/'),acc],capture_output=True,text=True).stdout
    print(o.strip()[:600])
    if expr: print('EXPR:',subprocess.run(['node','/home/claude/farolab/tools/verificador-angular/eval.mjs','http://localhost:4301'+os.environ.get('RUTA','/'),'900',expr],capture_output=True,text=True).stdout.strip())
    srv.kill()
