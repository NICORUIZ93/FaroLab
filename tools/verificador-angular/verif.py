# Verifica un capítulo de Angular: aplica los archivos de cada ejemplo en el proyecto real,
# compila con ng serve (HMR) y compara el texto de la página con el bloque ```resultado,
# y los códigos de error (NGxxxx/TSxxxx) con los de los bloques ```salida.
import re,sys,os,subprocess,time,json,html
md,proj=sys.argv[1],os.path.expanduser(sys.argv[2])
url='http://localhost:4301/'
import atexit
srv=None
_ssr=None
L=open(md).read().split('\n')
def strip_comments(lang,code):
    out=[]
    for ln in code:
        if lang in('ts','js') and re.match(r'^\s*//',ln): continue
        if lang=='html' and re.match(r'^\s*<!--.*-->\s*$',ln): continue
        if lang=='css' and re.match(r'^\s*/\*.*\*/\s*$',ln): continue
        out.append(ln)
    return out
# recorrer: tema, ejemplo, archivos, resultados
items=[];tema='';ej='';i=0
while i<len(L):
    l=L[i]
    if l.startswith('### Tema'): tema=l[4:60]; ej=''
    m=re.match(r'^\*\*Ejemplo (\d+)',l)
    if m: ej=m.group(1)
    for cmd in re.findall(r'`(ng (?:g|generate) (?:c|component|environments|interceptor|s|service|application|library)(?: [\w/-]+)?(?: --[\w-]+)*)`',l):
        if '--dry-run' not in cmd: items.append(('cmd',tema,ej,cmd,'',[],i+1))
    if '\"security\": { \"allowedHosts\": [\"localhost\"] }' in l: items.append(('hosts',tema,ej,'','',[],i+1))
    mdel=re.search(r'[Bb]orra `(src/[\w./-]+\.ts)`',l)
    if mdel: items.append(('del',tema,ej,mdel.group(1),'',[],i+1))
    if 'Reinicia el servidor' in l: items.append(('restart',tema,ej,'','',[],i+1))
    mb=re.match(r'^```(\w+)',l)
    if mb:
        j=i+1
        while not L[j].startswith('```'): j+=1
        lang=mb.group(1); body=L[i+1:j]
        title=''
        for k in range(i-1,max(i-4,-1),-1):
            t=re.match(r'^`([^`]+\.(ts|html|css|json|txt|mjs|yaml))`',L[k].strip())
            if t: title=t.group(1); break
        if lang=='yaml' and title.startswith('api/'):
            items.append(('file',tema,ej,title,lang,body,i+1))
        elif lang=='json' and title=='tsconfig.json':
            items.append(('file',tema,ej,title,lang,body,i+1))
        elif (lang in('ts','html','css','js') or (lang in('text','txt') and title.endswith('.txt')) or (lang=='json' and title.startswith('public/'))) and title and not title.startswith(('e2e/','cypress/')) and not title.endswith('.stories.ts') and ('src/' in title or 'public/' in title or title.startswith('api/') or title.startswith('projects/')):
            items.append(('file',tema,ej,title,lang,body,i+1))
        elif lang=='resultado': items.append(('res',tema,ej,'','',body,i+1))
        elif lang=='salida':
            for b in body:
                mc=re.match(r'^\$ (ng (?:g|generate) (?:c|component|environments|interceptor|s|service|application|library)(?: [\w/-]+)?(?: --[\w-]+)*)\s*$',b)
                if mc and '--dry-run' not in mc.group(1): items.append(('cmd',tema,ej,mc.group(1),'',[],i+1))
            items.append(('sal',tema,ej,'','',body,i+1))
        i=j
    i+=1
# Capítulos que usan el servidor de práctica del capítulo 16 sin traer su código
if 'localhost:4416' in '\n'.join(L) and not any(it[0]=='file' and it[3].startswith('api/') for it in items):
    m16=open(os.path.join(os.path.dirname(md),'modulo-16.md')).read()
    cod=re.search(r'`api/servidor\.mjs`\n\n```js\n(.*?)\n```',m16,re.S).group(1)
    os.makedirs(os.path.join(proj,'api'),exist_ok=True); open(os.path.join(proj,'api/servidor.mjs'),'w').write(cod+'\n')
    subprocess.run('pkill -f "node api/servidor.mjs"',shell=True); time.sleep(0.5)
    _api=subprocess.Popen(['node','api/servidor.mjs'],cwd=proj,stdout=open('/tmp/api.log','a'),stderr=subprocess.STDOUT); atexit.register(_api.kill); time.sleep(1)
# Temas que la lección pide hacer en un proyecto aparte: no tocan el proyecto principal
_sec=re.split(r'\n(?=### Tema )','\n'.join(L)); _aparte={x.split('\n')[0][4:60] for x in _sec if x.startswith('### Tema') and 'proyecto aparte' in x}
items=[it for it in items if it[1] not in _aparte]
apps=set()
def build_proj(n):
    r=subprocess.run('npx ng build '+n,shell=True,cwd=proj,capture_output=True,text=True)
    return re.sub(r'\x1b\[[0-9;]*m','',r.stdout+r.stderr), r.returncode
srv2=None
def serve_admin():
    global srv2
    if srv2: srv2.kill()
    for n in ('admin','pedidos'):
        if os.path.isdir(os.path.join(proj,'dist',n,'browser')):
            srv2=subprocess.Popen(['node','/home/claude/farolab/tools/verificador-angular/spa.mjs',os.path.join(proj,'dist',n,'browser'),'4302'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); atexit.register(srv2.kill); time.sleep(0.6); return
def build():
    global srv
    _extra=''
    for n in ('ui-espiga','admin','pedidos'):
        if os.path.isdir(os.path.join(proj,'projects',n)):
            _o,_rc=build_proj(n); _extra+=_o
    serve_admin()
    r=subprocess.run('npx ng build --configuration '+os.environ.get('CONF','development'),shell=True,cwd=proj,capture_output=True,text=True)
    out=_extra+re.sub(r'\x1b\[[0-9;]*m','',r.stdout+r.stderr)
    if os.path.exists(os.path.join(proj,'src','server.ts')):
        global _ssr
        try: _ssr.kill()
        except Exception: pass
        _ssr=subprocess.Popen(['node',os.path.join(proj,'dist',json.load(open(os.path.join(proj,'package.json')))['name'],'server','server.mjs')],cwd=proj,env={**os.environ,'PORT':'4301'},stdout=open('/tmp/ssr.log','a'),stderr=subprocess.STDOUT)
        atexit.register(_ssr.kill); time.sleep(1.2)
        return out, r.returncode
    if srv is None:
        srv=subprocess.Popen(['node','/home/claude/farolab/tools/verificador-angular/spa.mjs',os.path.join(proj,'dist',json.load(open(os.path.join(proj,'package.json')))['name'],'browser'),'4301'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); atexit.register(srv.kill); time.sleep(1)
    return out, r.returncode
def wait_build(t0):
    for _ in range(60):
        time.sleep(1)
        log=open('/tmp/ngserve.log',errors='ignore').read()
        if log.rfind('Application bundle generation complete')>t0 or log.rfind('ERROR')>t0: time.sleep(1.5); return log[t0:]
    return open('/tmp/ngserve.log',errors='ignore').read()[t0:]
def page_text(u=None):
    r=subprocess.run(['node','/home/claude/farolab/tools/verificador-angular/consola.mjs',u or url],capture_output=True,text=True)
    m=re.search(r'TEXTO: (.*)',r.stdout); return (m.group(1) if m else ''), r.stdout+r.stderr
norm=lambda s: re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',s))).strip()
def form_acc(li):
    li=li.strip()
    m=re.match(r'^Así se ve la página después de tocar «([^»]+)»[.:]$',li)
    if m: return [['tocar',m.group(1),1]]
    m=re.match(r'^Después de cambiar el \S+ por un (\S+):$',li)
    if m: return [['rellenar',0,m.group(1)]]
    m=re.match(r'^Después de cambiar la cantidad a (\S+):$',li)
    if m: return [['numero',m.group(1)],['afuera']]
    m=re.match(r'^Después de escribir «([^»]+)» y salir del campo:$',li)
    if m: return [['campo',0,m.group(1)],['afuera']]
    if li=='Al abrir la página no hay mensaje. Después de hacer clic en el campo y luego afuera, sin escribir:': return [['foco',0],['afuera']]
    m=re.match(r'^Después de tocar «Agregar producto» y escribir «([^»]+)» en el campo nuevo:$',li)
    if m: return [['tocar','Agregar producto',1],['ultimo',m.group(1)]]
    m=re.match(r'^Después de agregar «([^»]+)» y tocar el primer «Quitar»:$',li)
    if m: return [['tocar','Agregar producto',1],['ultimo',m.group(1)],['tocarN','Quitar',0]]
    if li=='Después de escribir tres espacios:': return [['campo',0,'   '],['afuera']]
    if li.startswith('Después de agregar en `/productos/1` dos panes de bono'):
        return [['tocar','Agregar al carrito',2],['irA','/productos/3'],['tocar','Agregar al carrito',1],['tocar','Carrito',1],['esperar',400]]
    if li.startswith('Con un pan de bono y una mantecada en el carrito, en `/pedido`'):
        return [['tocar','Agregar al carrito',1],['irA','/productos/3'],['tocar','Agregar al carrito',1],['irA','/pedido'],['campo',0,'Ana'],['campo',1,'ana@'],['afuera'],['esperar',300]]
    if li.startswith('Con `ana@correo.co` en el correo, después de tocar «Enviar pedido»'):
        return [['tocar','Agregar al carrito',1],['irA','/productos/3'],['tocar','Agregar al carrito',1],['irA','/pedido'],['campo',0,'Ana'],['campo',1,'ana@correo.co'],['afuera'],['tocar','Enviar pedido',1],['esperar',500]]
    if li.startswith('Con la cookie `XSRF-TOKEN=abc123` creada'): return [['js',"document.cookie='XSRF-TOKEN=abc123'"],['tocar','Enviar pedido',1],['esperar',500]]
    if li.endswith('Después de presionar Tab y luego la flecha derecha:'): return [['tecla','Tab'],['tecla','ArrowRight'],['esperar',200]]
    m=re.match(r'^Después de escribir «([^»]+)» y cambiar la cantidad a (\S+):$',li)
    if m: return [['campo',0,m.group(1)],['numero',m.group(2)],['afuera']]
    m=re.match(r'^Después de escribir «([^»]+)», poner (\S+) y elegir ([^:]+):$',li)
    if m: return [['campo',0,m.group(1)],['numero',m.group(2)],['elegir',m.group(3).strip()],['afuera']]
    m=re.match(r'^Justo después de escribir «([^»]+)» y tocar «([^»]+)»:$',li)
    if m: return [['campo',0,m.group(1)],['tocarRapido',m.group(2)],['esperar',60]]
    m=re.match(r'^Justo después de escribir «([^»]+)»:$',li)
    if m: return [['campo',0,m.group(1)]]
    m=re.match(r'^Después de escribir «([^»]+)»,? y (?:el [a-záéíóúñ]+ )?«([^»]+)»:$',li)
    if m: return [['campo',0,m.group(1)],['campo',1,m.group(2)],['afuera']]
    return None
def _shot_ok(line):
    return os.environ.get('SHOTS') and os.path.exists(os.path.join(os.environ['SHOTS'],f'L{line}.png'))
ok=fail=0;pend=[]
pendientes=[]
last_build=''
cmd_hechos={}
ultimo_clic=None
ultimas_acc=[]
for it in items:
    kind,tema,ej,title,lang,body,line=it
    if kind=='hosts':
        _aj=os.path.join(proj,'angular.json'); _j=json.load(open(_aj))
        _o=_j['projects'][json.load(open(os.path.join(proj,'package.json')))['name']]['architect']['build']['options']
        _o['security']={'allowedHosts':['localhost']}; json.dump(_j,open(_aj,'w'),indent=2); pendientes.append(0); continue
    if kind=='del':
        try: os.remove(os.path.join(proj,title)); pendientes.append(0)
        except FileNotFoundError: pass
        continue
    if kind=='restart':
        subprocess.run('pkill -f "node api/servidor.mjs"',shell=True); time.sleep(0.5)
        api=subprocess.Popen(['node','api/servidor.mjs'],cwd=proj,stdout=open('/tmp/api.log','a'),stderr=subprocess.STDOUT); atexit.register(api.kill); time.sleep(1); continue
    if kind=='cmd':
        if cmd_hechos.get(title): continue
        cmd_hechos[title]=1
        t0=0
        subprocess.run('npx '+title,shell=True,cwd=proj,capture_output=True); pendientes.append(t0); continue
    if kind=='file':
        path=os.path.join(proj,title); os.makedirs(os.path.dirname(path),exist_ok=True)
        t0=0
        open(path,'w').write('\n'.join(strip_comments(lang,body))+'\n')
        if title.startswith('api/') and title.endswith('.mjs'):
            subprocess.run('pkill -f "node api/servidor.mjs"',shell=True); time.sleep(0.5)
            api=subprocess.Popen(['node',title],cwd=proj,stdout=open('/tmp/api.log','a'),stderr=subprocess.STDOUT); atexit.register(api.kill); time.sleep(1)
        pendientes.append(t0)
    else:
        if pendientes:
            last_build,rc=build(); pendientes=[]
        txt='\n'.join(body)
        if kind=='res':
            ctx=' '.join(L[max(0,line-12):line])
            if 'localhost:8080' in ctx or 'Nginx' in tema or 'Native Federation' in tema or ': Nx ' in tema:
                print(f'SKIP L{line} {tema[:28]} ej{ej} (nginx/Docker: comprobado aparte)'); continue
            mu=re.search(r'http://localhost:4200(/[\w./-]+\.txt)',ctx)
            mapi=re.search(r'[Aa]bre `(http://localhost:4416/[^`]+)`',L[line-3] if line>=3 else '')
            if mapi:
                got=subprocess.run(['curl','-s',mapi.group(1)],capture_output=True,text=True).stdout; raw=got
            elif mu:
                got=subprocess.run(['curl','-s','http://localhost:4301'+mu.group(1)],capture_output=True,text=True).stdout; raw=got
            else:
                # acciones descritas en el párrafo siguiente al bloque
                nxt=''
                k=line
                while k<len(L) and not L[k].startswith('```'): k+=1
                k+=1
                while k<len(L) and not L[k].strip(): k+=1
                nxt=L[k] if k<len(L) else ''; nxt0=nxt
                acc=[]
                NUM={'una':1,'dos':2,'tres':3,'cuatro':4,'cinco':5}
                prev=''
                k2=line-2
                while k2>0 and not L[k2].strip(): k2-=1
                linea=L[k2]
                NUMW={'uno':1,'dos':2,'tres':3,'cuatro':4,'cinco':5}
                ms_=re.search(r'[Aa] los (uno|dos|tres|cuatro|cinco) segundos y medio',linea)
                mw=re.search(r'[Aa] los (\d+) segundos.*?[Dd]espués de (?:esperar \d+ segundos y )?tocar «([^»]+)»',linea) or re.search(r'[Dd]espués de esperar (\d+) segundos y tocar «([^»]+)»',linea)
                ruta_ini=''
                _fa=form_acc(linea)
                if _fa:
                    acc+=_fa; prev='__hecho__'
                    if any(x[0]=='irA' for x in _fa): ruta_ini='/productos/1'
                elif mw and not ms_:
                    acc+=[['esperarDesdeAbrir',int(mw.group(1))*1000],['tocar',mw.group(2),1]]; prev='__hecho__'
                elif ms_:
                    acc.append(['esperarDesdeAbrir',NUMW[ms_.group(1)]*1000+500]); prev='__hecho__'
                elif 'escribir «pan» seguido, esperar, borrar la n y volverla a poner rápido' in linea:
                    acc+=[['esperar',500],['teclas','pan'],['esperar',600],['borrar',1],['teclas','n'],['esperar',600]]; prev='__hecho__'
                elif 'Con lo mismo escrito' in linea and ultimas_acc:
                    acc+=ultimas_acc; prev='__hecho__'
                elif 'Se escribió «pan», a los 0,7 segundos se cambió por «man» y se esperaron 3,6 segundos' in linea:
                    acc+=[['teclas','pan'],['esperar',700],['reemplazar','man'],['esperar',3600]]; prev='__hecho__'
                elif 'tocar dos veces la primera caja' in linea:
                    acc+=[['tocarIdx',0],['tocarIdx',0]]; prev='__hecho__'
                elif 'tocar el botón dos veces' in linea:
                    acc+=[['tocarIdx',0],['tocarIdx',0]]; prev='__hecho__'
                elif 'agregar un pan y esperar un rato' in linea:
                    acc+=[['tocarIdx',0],['esperarDesdeAbrir',4200]]; prev='__hecho__'
                elif L[k2].startswith('Después de') and 'escribir «' in L[k2]:
                    for mm in re.finditer(r'(tocar|escribir) «([^»]+)»',L[k2]):
                        acc.append(['tocar',mm.group(2),1] if mm.group(1)=='tocar' else ['escribir',mm.group(2)])
                    prev='__hecho__'
                elif re.search(r'tocar (los dos botones|también el segundo)',L[k2]):
                    acc+= [['tocarIdx',0],['tocarIdx',1]]; prev='__hecho__'
                elif 'mismos' in L[k2] and 'clics' in L[k2] and ultimas_acc:
                    acc+= ultimas_acc; prev='__hecho__'
                elif 'Después de' in L[k2] and not L[k2].startswith('```'): prev=L[k2][L[k2].index('Después de'):]
                if prev and 'tocar «' in prev and ' en ' not in prev and 'sin red' not in prev and 'luego' not in prev and 'localhost' not in prev:
                    NUMV={'una vez':1,'dos veces':2,'tres veces':3,'cuatro veces':4,'cinco veces':5,'seis veces':6}
                    for mm in re.finditer(r'«([^»]+)»(?: (una vez|dos veces|tres veces|cuatro veces|cinco veces|seis veces))?',prev[prev.index('tocar'):]):
                        acc.append(['tocar',mm.group(1),NUMV.get(mm.group(2),1)])
                    if 'recarg' in prev: acc.append(['recargar'])
                    prev='__hecho__'
                cap=L[k2].strip() if L[k2].strip().endswith(':') else ''
                frase=('' if prev=='__hecho__' else prev) or ('' if (cap or prev=='__hecho__') else (nxt if re.match(r'^(Así se ve|Después de|Al)',nxt) else ''))
                ma=re.match(r'^Así se ve (?:la página )?después de tocar (.+?)[.:]',nxt0)
                ruta=''
                mr0=re.match(r'^En `localhost:4200(/[^`]*)`:$',L[k2].strip())
                if mr0 and not acc: ruta=mr0.group(1)
                _rx=r'(?:Así se ve en|Así se ve al abrir|^Abre|^En|[Dd]espués de entrar a|escribe en la barra) `localhost:4200(/[^`]*)`(?: y tocar «?([^»:.,]+)»?)?'
                mr=None if ruta else (re.search(_rx,L[k2]) or re.search(_rx,nxt0))
                if mr and not acc:
                    ruta=mr.group(1)
                    if mr.group(2): acc.append(['tocar',mr.group(2).strip(),1])
                    frase=''
                if 'ng serve' in L[k2] or 'ng serve' in nxt0:
                    _c=os.environ.get('CONF'); os.environ['CONF']='development'; last_build,_=build(); os.environ['CONF']=_c or 'production'; pendientes.append(0)
                _lg=[['campo',0,'ana@espiga.co'],['campo',1,'pandebono'],['tocar','Entrar',1],['esperar',700]]
                ml=re.search(r'En `/login`, escribe `([^`]+)` y `([^`]+)` y toca «Entrar»',L[k2]+' '+nxt0)
                mi=re.match(r'^(?:`ng build` termina sin errores\. )?Después de ingresar(?: con `[^`]+` y `[^`]+`)?(?: y tocar «([^»]+)»)?:$',linea.strip())
                if ml and not acc:
                    ruta='/login'; acc=[['campo',0,ml.group(1)],['campo',1,ml.group(2)],['tocar','Entrar',1],['esperar',700]]; prev='__hecho__'; frase=''
                elif mi and not acc:
                    ruta='/login'; acc=list(_lg)+([['tocar',mi.group(1),1],['esperar',400]] if mi.group(1) else []); prev='__hecho__'; frase=''
                if not acc and prev!='__hecho__':
                    mba=re.search(r'al escribir `(/[^`]+)` en la barra',nxt0)
                    if mba and not ruta: ruta=mba.group(1)
                    mb2=re.search(r'después de tocar el botón dos veces en `(/[^`]+)`',nxt0)
                    if mb2:
                        ruta=mb2.group(1); acc+=[['tocarIdx',0],['tocarIdx',0],['esperar',300]]; frase=''
                    mesc=re.search(r'En la prueba se escribió `([^`]+)`','\n'.join(L[max(0,line-45):line]))
                    if mesc: acc+=[['campo',0,mesc.group(1)],['esperar',200]]; frase=''
                    if re.search(r'un clic dio «Unidades: 1»',nxt0): acc+=[['tocarTexto','Agregar'],['esperar',200]]; frase=''
                    if re.search(r'El primer Tab llevó el foco al botón; Enter sumó 1 y Espacio sumó otro',nxt0): acc+=[['tecla','Tab'],['tecla','Enter'],['tecla','Space'],['esperar',200]]; frase=''
                    if re.search(r'pero ahora, al tocar «([^»]+)»',nxt0) and not acc:
                        acc+=[['tocar',re.search(r'al tocar «([^»]+)»',nxt0).group(1),1],['esperar',300]]; frase=''
                    if nxt0.startswith('Al abrir, el foco entró solo a «Confirmar»') and not acc: acc+=[['tocar','Hacer pedido',1],['esperar',300]]; frase=''
                    if nxt0.startswith('Es la página después de dos clics') and not acc: acc+=[['tocarIdx',0],['tocarIdx',0],['esperar',300]]; frase=''
                    mpg=re.search(r'Es la página (?:después de tocar «([^»]+)»|con el modal abierto)',nxt0)
                    if mpg and not acc:
                        acc+=[['tocar',mpg.group(1) or 'Hacer pedido',1],['esperar',400]]; frase=''
                    mt1=re.search(r'se tocó «([^»]+)» (una|dos|tres) ve',nxt0)
                    mt2=re.search(r'tocar «([^»]+)» (?:sumó|y ese primer clic)|se pidió al tocar «([^»]+)»',nxt0)
                    mt3=re.search(r'`localStorage\.setItem\(([^`]*)\)`',nxt0)
                    if mt1: acc+=[['tocar',mt1.group(1),{'una':1,'dos':2,'tres':3}[mt1.group(2)]],['esperar',400]]; frase=''
                    elif mt2: acc+=[['tocar',mt2.group(1) or mt2.group(2),1],['esperar',800]]; frase=''
                    elif mt3: acc+=[['js','localStorage.setItem('+mt3.group(1)+')'],['recargar'],['esperar',500]]; frase=''
                if nxt0.startswith('Así se ve el primer') and not acc: acc.append(['esperarDesdeAbrir',300])
                if ma and not acc:
                    frase=''
                    NUMV={'una vez':1,'dos veces':2,'tres veces':3,'cuatro veces':4}
                    for parte in re.split(r', | y ',ma.group(1)):
                        parte=re.sub(r'^luego ','',parte.strip())
                        mm=re.match(r'^«?([^»]+?)»?(?: (una vez|dos veces|tres veces|cuatro veces))?$',parte.strip())
                        if mm and mm.group(1) not in ('los tres botones en orden',): acc.append(['tocar',mm.group(1),NUMV.get(mm.group(2),1)])
                if cap and not prev:
                    mt=re.search(r'[Aa] los (\d+) (segundos|ms)( de tocar «([^»]+)»)?',cap)
                    if mt:
                        ms=int(mt.group(1))*(1000 if mt.group(2)=='segundos' else 1)
                        if mt.group(4): acc+= [['tocar',mt.group(4),1],['esperarDesdeClic',ms]]
                        else: acc.append(['esperarDesdeAbrir',ms])
                    elif re.search(r'[Aa] los (\d+) ms:',cap) is None and 'sin red' in cap:
                        pass
                    if 'sin red' in cap:
                        mt2=re.search(r'tocar «([^»]+)»',cap); acc=[['offline']]+([['tocar',mt2.group(1),1]] if mt2 else [])+[['esperarDesdeClic',1500]]
                    if re.match(r'^A los (\d+) ms:$',cap):
                        # continúa la secuencia del resultado anterior: repetir el clic previo y esperar desde él
                        mt3=re.match(r'^A los (\d+) ms:$',cap); acc=[['tocar',ultimo_clic,1],['esperarDesdeClic',int(mt3.group(1))]] if ultimo_clic else acc
                    if cap.startswith('Después de tocar'):
                        frase=cap
                men=re.search(r'tocar «([^»]+)» en (.+?)[:.]?$',frase)
                if men and ' en ' in frase:
                    for prod in re.findall(r'en (?:el|la|los|las) ([a-záéíóúñ ]+?)(?=,| y |:|$)','en '+men.group(2)):
                        acc.append(['tocarEn',men.group(1),prod.strip()])
                    frase=''
                for mm in re.finditer(r'tocar ([+\-]) (una|dos|tres|cuatro|cinco) veces',frase):
                    acc.append(['tocar',mm.group(1),NUM[mm.group(2)]])
                for mm in re.finditer(r'luego «([^»]+)»',frase): acc.append(['tocar',mm.group(1),1])
                frase=re.sub(r'tocar [+\-] (una|dos|tres|cuatro|cinco) veces|luego «[^»]+»','',frase)
                nxt=frase
                if frase:
                    for mm in re.finditer(r'(escribir|tocar|presionar) «?([^»,.]*)»?(?: (una|dos|tres|cuatro|cinco) veces)?',nxt):
                        if mm.group(1)=='escribir': acc.append(['escribir',mm.group(2)])
                        elif mm.group(1)=='tocar': acc.append(['tocar',mm.group(2),NUM.get(mm.group(3),1)])
                        elif 'Enter' in mm.group(2): acc.append(['enter'])
                if cap and 'sin red' in cap:
                    mt2=re.search(r'tocar «([^»]+)»',cap); acc=[['offline']]+([['tocar',mt2.group(1),1]] if mt2 else [])+[['esperarDesdeClic',1500]]
                seccion='\n'.join(L[max(0,line-60):line])
                ultimo_ej=seccion.rfind('**Ejemplo')
                if 'red se puso lenta' in seccion[ultimo_ej:] or ('red se puso lenta' in seccion and re.match(r'^A los \d+ ms:$',cap or '')):
                    acc=[['lento',500]]+acc
                apagado='servidor apagado' in nxt0
                if apagado: subprocess.run('pkill -f "node api/servidor.mjs"',shell=True); time.sleep(0.5)
                if acc: ultimas_acc=list(acc)
                for a in acc:
                    if a[0]=='tocar': ultimo_clic=a[1]
                _urlbase=url
                for _ln in reversed(L[max(0,line-45):line]):
                    if re.search(r'ng (?:build|serve) admin',_ln) or _ln.startswith('`projects/admin/'): _urlbase='http://localhost:4302'; break
                    if _ln.startswith('`src/app/'): break
                if ruta_ini and not ruta: ruta=ruta_ini
                _shot=[os.path.join(os.environ['SHOTS'],f'L{line}.png')] if os.environ.get('SHOTS') else []
                if acc or ruta or _shot:
                    r=subprocess.run(['node','/home/claude/farolab/tools/verificador-angular/act.mjs',_urlbase.rstrip('/')+(ruta or '/'),json.dumps(acc)]+_shot,capture_output=True,text=True)
                    m2=re.search(r'TEXTO: (.*)',r.stdout); got=m2.group(1) if m2 else ''; raw=r.stdout+r.stderr
                else:
                    got,raw=page_text(_urlbase.rstrip('/')+'/')
                if apagado:
                    api=subprocess.Popen(['node','api/servidor.mjs'],cwd=proj,stdout=open('/tmp/api.log','a'),stderr=subprocess.STDOUT); atexit.register(api.kill); time.sleep(1)
            if not got and os.environ.get('DBG'): print('RAW:',raw[:700])
            exp=norm(txt)
            if os.environ.get('UNA_CAPTURA') and _shot_ok(line):
                print('CAPTURA', line, tema[:40], '|', got[:160]); sys.exit(0)
            gotn=re.sub(r'\s*\|\s*',' ',got)
            _ws=[w for w in re.findall(r'[\wáéíóúñÁÉÍÓÚÑ$.,:!¡¿?«»%-]+',exp) if not re.match(r'^\d{1,2}:\d{2}',w) and w not in ('p.','m.','a.')]
            good=all(w in gotn for w in _ws) if exp else True
            print(('OK  ' if good else 'DIF ')+f'L{line} {tema[:28]} ej{ej} resultado', '' if good else f'\n     esperado: {exp[:150]}\n     obtenido: {gotn[:150]}\n     build: '+' / '.join(l for l in last_build.splitlines() if 'ERROR' in l)[:300])
            ok+=good; fail+=not good
        else:
            if 'OpenAPI' in tema and 'valor' in '\n'.join(L[max(0,line-8):line]):
                print(f'SKIP L{line} {tema[:28]} ej{ej} (contrato cambiado: comprobado aparte)'); continue
            mcb=re.search(r'^\$ ng build (\w[\w-]*)$',txt,re.M)
            codes=set(re.findall(r'\b(NG\d{4,5}|TS\d{4})\b',txt))
            if codes and mcb and mcb.group(1) not in ('ui-espiga',):
                if re.search(r'todavía no existe','\n'.join(L[max(0,line-30):line])):
                    import shutil; shutil.rmtree(os.path.join(proj,'dist','ui-espiga'),ignore_errors=True)
                _o,_rc=build_proj(mcb.group(1)); got=set(re.findall(r'\b(NG\d{4,5}|TS\d{4})\b',_o))
                good=codes<=got
                print(('OK  ' if good else 'DIF ')+f'L{line} {tema[:28]} ej{ej} salida-build {sorted(codes)}', '' if good else f'obtenido {sorted(got)}')
                ok+=good; fail+=not good; continue
            for m_ in re.finditer(r'^\$ (npx ng-openapi-gen [^\n]+)$',txt,re.M):
                subprocess.run(m_.group(1),shell=True,cwd=proj,capture_output=True); pendientes.append(0)
            if not codes:
                for m_ in re.finditer(r'^\$ ng build(?: (\w[\w-]*))?$',txt,re.M):
                    if m_.group(1): build_proj(m_.group(1))
                    else: pendientes.append(0)
                if re.search(r'^\$ ng build',txt,re.M): serve_admin()
            if codes and ('ng test' in txt or 'vitest' in txt):
                print(f'SKIP L{line} {tema[:28]} ej{ej} (prueba unitaria: vtest.py)'); continue
            if codes and 'ng serve' in txt:
                _c=os.environ.get('CONF'); os.environ['CONF']='development'; build(); os.environ['CONF']=_c or 'production'
                _acc=[['tocar',m_.group(1),1] for m_ in re.finditer(r'\(se toca «([^»]+)»\)',txt)]
                r=subprocess.run(['node','/home/claude/farolab/tools/verificador-angular/act.mjs',url,json.dumps(_acc)],capture_output=True,text=True)
                raw=r.stdout+r.stderr; got=set(re.findall(r'\b(NG\d{4,5}|TS\d{4})\b',raw))
                good=codes<=got
                print(('OK  ' if good else 'DIF ')+f'L{line} {tema[:28]} ej{ej} salida-dev {sorted(codes)}', '' if good else f'obtenido {sorted(got)} | {raw[:200]}')
                ok+=good; fail+=not good
                build(); continue
            if codes:
                clean=re.sub(r'\x1b\[[0-9;]*m','',last_build)
                got=set(re.findall(r'\b(NG\d{4,5}|TS\d{4})\b',clean))
                if not codes<=got:
                    _,raw=page_text(); got|=set(re.findall(r'\b(NG\d{4,5}|TS\d{4})\b',raw))
                good=codes<=got
                print(('OK  ' if good else 'DIF ')+f'L{line} {tema[:28]} ej{ej} salida {sorted(codes)}', '' if good else f'obtenido {sorted(got)}')
                ok+=good; fail+=not good
print(f'RESUMEN ok={ok} diferencias={fail}')
