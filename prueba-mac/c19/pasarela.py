# Pasarela de pagos de mentira, para el ejercicio: python3 pasarela.py
# Rechaza (402) los cargos de más de 500000. DEMORA=6 tarda 6 s en responder;
# con LENTAS=2 solo tardan las dos primeras respuestas
# Arranca con FALLAR=1 para que cobre la primera vez pero corte antes de responder
# POST /modo cambia DEMORA, PERDER_AVISOS y formato (1 o 2) en marcha. Con AVISOS_URL manda además un aviso firmado; con PERDER_AVISOS=1 ese aviso se pierde
import hashlib, hmac, json, os, sys, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

cargos = []          # todo lo que se le ha cobrado al cliente
por_clave = {}       # Idempotency-Key -> cargo ya hecho
fallos = int(os.environ.get('FALLAR', '0'))
demora = int(os.environ.get('DEMORA', '0'))
lentas = int(os.environ.get('LENTAS', '1000'))

avisos_url = os.environ.get('AVISOS_URL')
secreto = os.environ.get('SECRETO', 'secreto-de-practica')
perder = os.environ.get('PERDER_AVISOS') == '1'
formato = int(os.environ.get('FORMATO', '1'))  # 2 = la «versión nueva» de la pasarela

def como_ella(cargo):
    # la versión 2 cambia nombres, usa centavos y envuelve todo en "data"
    if formato == 1:
        return {k: cargo[k] for k in ('pedidoId', 'valor', 'recibo')}
    return {'id': cargo['recibo'], 'reference': f"pedido-{cargo['pedidoId']}",
            'amount_in_cents': cargo['valor'] * 100, 'status': 'APPROVED'}

def uno(cargo):
    return como_ella(cargo) if formato == 1 else {'data': como_ella(cargo)}

def respuesta_de(cargo):
    return {'recibo': cargo['recibo']} if formato == 1 else uno(cargo)

def avisar(cargo):
    time.sleep(1)
    cuerpo = json.dumps(uno(cargo))
    t = int(time.time())
    firma = hmac.new(secreto.encode(), f'{t}.{cuerpo}'.encode(), hashlib.sha256).hexdigest()
    pedido = urllib.request.Request(avisos_url, cuerpo.encode(),
        {'Content-Type': 'application/json', 'X-Firma': f't={t},v1={firma}'})
    try:
        with urllib.request.urlopen(pedido, timeout=5) as respuesta:
            print(f'aviso de {cargo["recibo"]} entregado: {respuesta.status}')
    except OSError as error:
        print(f'aviso de {cargo["recibo"]} fallido: {error}')

class Pasarela(BaseHTTPRequestHandler):
    def do_POST(self):
        global fallos, demora, perder, formato
        datos = json.loads(self.leer())
        if self.path == '/modo':  # solo para practicar: cambia el comportamiento sin reiniciar
            demora = int(datos.get('demora', 0))
            perder = bool(datos.get('perderAvisos', False))
            formato = int(datos.get('formato', formato))  # si no viene, se conserva
            return self.responder({'demora': demora, 'perderAvisos': perder, 'formato': formato})
        clave = self.headers.get('Idempotency-Key')
        if clave in por_clave:
            print(f'clave repetida {clave}: devuelvo el recibo {por_clave[clave]["recibo"]}, no cobro')
            self.tardar()
            return self.responder(respuesta_de(por_clave[clave]))
        if datos['valor'] > 500000:
            print(f'RECHAZADO {datos}: fondos insuficientes')
            return self.responder({'motivo': 'fondos insuficientes'}, 402)
        recibo = {'recibo': f'R-{len(cargos) + 1}'}
        cargos.append({**datos, **recibo, 'clave': clave})
        if clave:
            por_clave[clave] = cargos[-1]
        print(f'COBRADO {datos} clave={clave} -> {recibo["recibo"]}')
        if avisos_url and perder:
            print(f'el aviso de {recibo["recibo"]} se pierde')
        elif avisos_url:
            threading.Thread(target=avisar, args=(cargos[-1],)).start()
        if fallos > 0:
            fallos -= 1
            print('...y se corta la conexion antes de responder')
            self.close_connection = True
            return
        self.tardar()
        self.responder(respuesta_de(por_clave[clave] if clave else cargos[-1]))

    def leer(self):
        # Spring puede mandar el JSON de una vez o por trozos (chunked)
        if self.headers.get('Content-Length'):
            return self.rfile.read(int(self.headers['Content-Length']))
        cuerpo = b''
        while tam := int(self.rfile.readline().strip(), 16):
            cuerpo += self.rfile.read(tam)
            self.rfile.readline()
        self.rfile.readline()
        return cuerpo

    def tardar(self):
        global lentas
        if demora and lentas > 0:
            lentas -= 1
            time.sleep(demora)

    def do_GET(self):
        self.responder(cargos if formato == 1 else {'data': [como_ella(c) for c in cargos]})

    def responder(self, cuerpo, estado=200):
        datos = json.dumps(cuerpo).encode()
        self.send_response(estado)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(datos)))
        self.end_headers()
        try:
            self.wfile.write(datos)
        except BrokenPipeError:
            print('el cliente ya no esperaba la respuesta')

    def log_message(self, *args):
        pass

sys.stdout.reconfigure(line_buffering=True)
# En un contenedor hay que escuchar en todas las interfaces, no solo en localhost
ThreadingHTTPServer((os.environ.get('ESCUCHA', 'localhost'), 8099), Pasarela).serve_forever()
