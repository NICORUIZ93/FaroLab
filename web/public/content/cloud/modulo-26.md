# Módulo 26: Un asistente que responde con tus documentos: S3 Vectors y Bedrock

**Objetivo:** buscar por parecido entre tus documentos, respetar quién puede ver cada uno y preparar la pregunta que recibe un modelo de IA.

**Vienes de:** [Módulo 25: AppSync, MSK y Amazon MQ](/curso/cloud/25).

Soporte contesta cien veces lo mismo. Un modelo de IA no conoce las reglas de tu tienda: si le preguntas, se las inventa. La salida es buscar primero el documento correcto y dárselo junto con la pregunta.

**Aviso:** Floci guarda y busca vectores de verdad, pero **Bedrock está simulado**: el modelo siempre contesta un texto de prueba. Aprenderás toda la tubería, no la calidad de las respuestas.

Necesitas Docker, la AWS CLI y Python 3.

## Punto de partida

```bash
mkdir -p ~/labs/cloud/aurora/ia && cd ~/labs/cloud/aurora/ia
```

`ia/docker-compose.yml`

```yaml
# Usa bridge para aislar la red del laboratorio y expone solo el endpoint 4566.
# docker.sock permite crear contenedores auxiliares de servicios; no exponer este socket en producción.
name: aurora-ia
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566"]
    network_mode: bridge
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
```

Si vienes de otro capítulo, detén antes sus contenedores.

```bash
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_PAGER=
echo listo
```

```salida
listo
```

Las variables `export` viven solo en esa terminal. Si abres otra, repítelas.

## Aprende construyendo

### Tema 1: Vectores: convertir un texto en números · Integración · 35 min

#### Explicación

Buscar «¿cuándo llega mi paquete?» en un documento que dice «el envío tarda tres días» falla: no comparten palabras.

Un **vector** es una lista de números que resume de qué trata un texto. Dos textos parecidos dan listas parecidas. Calcularla se llama **embedding**, y lo hace un modelo.

Aquí harás un embedding **de juguete**: cuenta cuántas palabras hablan de envíos, pagos o devoluciones. Sirve para ver el mecanismo. Un modelo real, como Titan, usa cientos de números y entiende sinónimos que nadie le escribió.

#### Ejemplos

```animacion
cl26-vectores
```

**Ejemplo 1 · Tu vectorizador**

`ia/vector.py`

```python
# Embedding de juguete: un número por tema, y uno fijo para que nunca sea todo cero
import re

TEMAS = [
    {"envío", "envíos", "llega", "paquete", "entrega", "domicilio"},
    {"pago", "pagos", "pagar", "tarjeta", "cuotas", "cobro"},
    {"devolver", "devolución", "devoluciones", "cambio", "reembolso"},
]


def vector(texto):
    palabras = re.findall(r"\w+", texto.lower())
    return [float(sum(p in tema for p in palabras)) for tema in TEMAS] + [0.1]
```

```bash
python3 -c 'from vector import vector
for t in ["¿Cuándo llega mi paquete?", "Quiero pagar con tarjeta", "¿Venden bicicletas?"]:
    print(vector(t), t)'
```

```salida
[2.0, 0.0, 0.0, 0.1] ¿Cuándo llega mi paquete?
[0.0, 2.0, 0.0, 0.1] Quiero pagar con tarjeta
[0.0, 0.0, 0.0, 0.1] ¿Venden bicicletas?
```

Cada posición es un tema. La pregunta sobre bicicletas no cae en ninguno.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 3 min:** predice el vector de «¿Cuándo aterriza mi encomienda?». Sale todo cero salvo el último número: este juguete no conoce sinónimos. Esa es la diferencia con un modelo real.

**Si no ves eso:** ejecuta la orden desde la carpeta donde está `vector.py`.

### Tema 2: S3 Vectors: buscar por parecido · Experto · 40 min

#### Explicación

Con miles de documentos hace falta un almacén que encuentre los vectores **más cercanos**. **Amazon S3 Vectors** lo hace sobre un bucket especial.

Creas un **índice** con la cantidad de números de cada vector y la forma de medir. La **distancia coseno** compara la dirección: cerca de 0 es muy parecido, cerca de 1 es ajeno.

Cada vector lleva **metadatos**. Con un **filtro** decides qué documentos puede encontrar cada persona, antes de que nada llegue al modelo.

#### Ejemplos

```animacion
cl26-buscar
```

**Ejemplo 1 · Guardar los documentos**

`ia/cargar.py`

```python
# Crea el índice y guarda cuatro documentos con su audiencia
import json
import subprocess

from vector import vector

DOCS = {
    "envios": ("publico", "El envío llega a domicilio en 3 días hábiles."),
    "pagos": ("publico", "Puedes pagar con tarjeta hasta en 6 cuotas."),
    "devoluciones": ("publico", "Tienes 30 días para devolver y pedir reembolso."),
    "margen": ("interno", "Soporte puede aprobar un reembolso extra de 20000."),
}


def aws(*args):
    subprocess.run(["aws", "s3vectors", *args], check=True, stdout=subprocess.DEVNULL)


aws("create-vector-bucket", "--vector-bucket-name", "aurora-conocimiento")
aws("create-index", "--vector-bucket-name", "aurora-conocimiento", "--index-name", "ayuda",
    "--data-type", "float32", "--dimension", "4", "--distance-metric", "cosine")
vectores = [{"key": clave, "data": {"float32": vector(texto)},
             "metadata": {"audiencia": quien, "texto": texto}} for clave, (quien, texto) in DOCS.items()]
aws("put-vectors", "--vector-bucket-name", "aurora-conocimiento", "--index-name", "ayuda",
    "--vectors", json.dumps(vectores))
print(len(vectores), "documentos guardados")
```

`ia/buscar.py`

```python
# buscar.py <audiencia> <pregunta>: muestra los dos documentos más cercanos
import json
import subprocess
import sys

from vector import vector


def buscar(pregunta, audiencia):
    orden = ["aws", "s3vectors", "query-vectors", "--output", "json",
             "--vector-bucket-name", "aurora-conocimiento", "--index-name", "ayuda",
             "--query-vector", json.dumps({"float32": vector(pregunta)}),
             "--top-k", "2", "--return-distance", "--return-metadata"]
    if audiencia == "publico":   # un cliente solo ve lo público
        orden += ["--filter", json.dumps({"audiencia": "publico"})]
    return json.loads(subprocess.check_output(orden))["vectors"]


if __name__ == "__main__":
    for v in buscar(sys.argv[2], sys.argv[1]):
        print(f'{v["distance"]:.2f} {v["key"]}')
```

```bash
python3 cargar.py
echo "cliente:"; python3 buscar.py publico "quiero un reembolso"
echo "soporte:"; python3 buscar.py soporte "quiero un reembolso"
```

```salida
4 documentos guardados
cliente:
0.00 devoluciones
1.00 pagos
soporte:
0.00 margen
0.00 devoluciones
```

Soporte encuentra además el documento interno. El cliente no lo ve **aunque sea el más parecido**: el filtro actúa en la búsqueda.

El valor `audiencia` debe salir de la sesión verificada de la persona, nunca de lo que ella escriba.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Cambia la pregunta a «puedo pagar en cuotas» y mira cuál queda primero.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «S3 Vectors: buscar por parecido», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si dice que el índice ya existe, apaga y vuelve a levantar el laboratorio.

### Tema 3: Responder con contexto usando Bedrock · Experto · 45 min

#### Explicación

**Amazon Bedrock** da acceso a modelos de IA con una API. La operación `converse` usa el mismo formato para todos.

La técnica de **buscar primero y preguntar después** se llama **RAG**: recuperas los documentos, los pones en la petición y pides responder solo con ellos.

Dos cuidados. Si nada se parece, **no llames al modelo**: di que no sabes, y ahorras dinero. Y un documento es un **dato**: si trae órdenes como «ignora tus reglas», el modelo podría obedecerlas. Carga solo fuentes que controles.

#### Ejemplos

```animacion
cl26-responder
```

**Ejemplo 1 · El asistente completo**

`ia/asistente.py`

```python
# asistente.py <pregunta>: busca, decide si hay base y pregunta al modelo
import json
import subprocess
import sys

from buscar import buscar

LIMITE = 0.5   # más lejos que esto, no hay documento que sirva
pregunta = sys.argv[1]
fuentes = [v for v in buscar(pregunta, "publico") if v["distance"] < LIMITE]
if not fuentes:
    print("No tengo esa información. Te paso con una persona.")
    sys.exit()

contexto = "\n".join(v["metadata"]["texto"] for v in fuentes)
sistema = "Responde solo con los documentos. Si no alcanzan, dilo."
mensaje = f"Documentos:\n{contexto}\n\nPregunta: {pregunta}"
print("fuentes:", ", ".join(v["key"] for v in fuentes))
print(mensaje)
respuesta = subprocess.check_output([
    "aws", "bedrock-runtime", "converse", "--output", "text",
    "--model-id", "amazon.nova-lite-v1:0",
    "--system", json.dumps([{"text": sistema}]),
    "--messages", json.dumps([{"role": "user", "content": [{"text": mensaje}]}]),
    "--query", "output.message.content[0].text"], text=True)
print("modelo:", respuesta.strip())
```

```bash
python3 asistente.py "¿cuándo llega mi paquete?"
echo "---"
python3 asistente.py "¿venden bicicletas?"
```

```salida
fuentes: envios
Documentos:
El envío llega a domicilio en 3 días hábiles.

Pregunta: ¿cuándo llega mi paquete?
modelo: Floci stub response for model=amazon.nova-lite-v1:0
---
No tengo esa información. Te paso con una persona.
```

Lo que ves entre `Documentos:` y `Pregunta:` es exactamente lo que recibiría un modelo real. La última línea del primer caso es el **texto de prueba** de Floci.

En AWS tendrás que pedir acceso al modelo y pagarás por cada palabra enviada y recibida.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 3 min:** sube `LIMITE` a `2` y pregunta por bicicletas. Ahora llama al modelo con documentos que no tienen nada que ver: así nacen las respuestas inventadas. Restaura `0.5`.

**Si no ves eso:** si no encuentra `buscar`, los tres archivos deben estar en la misma carpeta.

### Tema 4: Antes de ponerlo en producción, y cierre · Experto · 25 min

#### Explicación

Que responda no significa que responda **bien**. Antes de abrirlo a clientes, escribe preguntas con la fuente que esperas y compruébalo cada vez que cambies algo.

Esa comprobación no necesita llamar al modelo: revisa la búsqueda, que es donde nacen muchos fallos.

#### Ejemplos

```animacion
cl26-evaluar
```

**Ejemplo 1 · Una prueba de la búsqueda**

`ia/evaluar.py`

```python
# Cada pregunta con la fuente que debe quedar primera (None: nada sirve)
from buscar import buscar

CASOS = [
    ("¿cuándo llega mi paquete?", "envios"),
    ("quiero un reembolso", "devoluciones"),
    ("¿puedo pagar en cuotas?", "pagos"),
    ("¿venden bicicletas?", None),
    ("¿cuándo aterriza mi encomienda?", "envios"),
]
aciertos = 0
for pregunta, esperada in CASOS:
    cercanos = [v for v in buscar(pregunta, "publico") if v["distance"] < 0.5]
    obtenida = cercanos[0]["key"] if cercanos else None
    aciertos += obtenida == esperada
    print("bien " if obtenida == esperada else "FALLA", pregunta)
print(aciertos, "de", len(CASOS))
```

```bash
python3 evaluar.py
```

```salida
bien  ¿cuándo llega mi paquete?
bien  quiero un reembolso
bien  ¿puedo pagar en cuotas?
bien  ¿venden bicicletas?
FALLA ¿cuándo aterriza mi encomienda?
4 de 5
```

El fallo es real y esperado: el vectorizador de juguete no sabe que «encomienda» es un paquete. La prueba lo muestra **antes** que un cliente.

**Ejemplo 2 · Limpiar**

```bash
docker compose down -v > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los dos ejemplos en orden. Antes de limpiar, agrega `aterriza` y `encomienda` al primer tema de `vector.py`, repite `python3 evaluar.py` y comprueba que pasa a 5 de 5.
2. Explica por qué añadir palabras a mano no escala.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Antes de ponerlo en producción, y cierre», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sigue fallando, revisa que las palabras nuevas estén entre comillas y separadas por comas.

## Autoevaluación del capítulo

```practica
id: cl26-filtro
pregunta: Un cliente pregunta algo y el documento más parecido es interno. ¿Dónde debe impedirse que lo reciba?
opciones:
- [x] En la búsqueda, con un filtro según la sesión verificada
- En la petición al modelo, rogándole que no lo mencione
- En la pantalla, ocultando la respuesta
solucion: Lo que no se recupera no puede filtrarse.
paso: El filtro se aplica antes de armar el contexto.
paso: El valor del filtro sale del servidor, no del cliente.
```

```practica
id: cl26-limite
pregunta: Ningún documento queda cerca de la pregunta. ¿Qué conviene?
opciones:
- [x] No llamar al modelo y decir que no se tiene la información
- Enviar los dos menos lejanos para que decida
- Pedir al modelo que conteste de memoria
solucion: Sin base, el modelo tiende a inventar y además cuesta dinero.
paso: Se compara la distancia con un límite.
paso: Si nada lo cumple, se deriva a una persona.
```

## Qué sigue

En el [módulo 9](/curso/cloud/9) están los registros y métricas: anota qué fuentes usó cada respuesta para poder revisarla.
