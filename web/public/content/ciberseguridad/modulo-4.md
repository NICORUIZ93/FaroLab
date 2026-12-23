# Módulo 4: Criptografía aplicada: hashes SHA-256, cifrado simétrico/asimétrico y firmas
**Vienes de:** [Módulo 3: Python para ciberseguridad: tu primera caja de herramientas](/curso/ciberseguridad/3).

**Sigues con:** [Módulo 5: Preparación de un pentest profesional: alcance, reglas y laboratorio víctima](/curso/ciberseguridad/5).

**Objetivo:** elegir la herramienta criptográfica correcta para cada problema y ver, ejecutándolo, qué pasa cuando se elige mal. No inventarás ningún algoritmo: usarás los que ya están revisados.

**Punto de partida:** Python 3 y OpenSSL (Módulo 0). Todo se crea en la subcarpeta `cripto` de `~/labs/ciberseguridad/aurora-cyber`.

**Para practicar:** contraseñas y mensajes de prueba. La librería `cryptography` es la más usada en Python para esto.

## Aprende construyendo

### Tema 1: Huellas, contraseñas y mensajes sellados · Intermedio · 50 min

#### Explicación

Tres operaciones se confunden todo el tiempo. **Codificar** (Base64) cambia la forma y cualquiera lo revierte. **Resumir** (hash) produce una huella que no se revierte. **Cifrar** oculta y solo se revierte con una clave.

**Para qué sirve:** no guardar una contraseña en Base64 creyendo que está protegida, ni usar un hash rápido donde hace falta uno lento.

**Cómo se hace:** para comprobar archivos, SHA-256. Para contraseñas, una función **lenta** y con **sal** (un valor al azar distinto por usuario), como scrypt o Argon2id. Para saber que un mensaje viene de quien comparte tu clave, **HMAC**.

**Por qué funciona:** la rapidez de SHA-256 es una virtud con archivos y un defecto con contraseñas, porque quien robe la base probará millones por segundo. La sal obliga a repetir el trabajo por cada usuario y la lentitud multiplica el costo de cada intento.

#### Ejemplos

```animacion
ciber4-claves
```

**Ejemplo 1 · Codificar, resumir y sellar**

`cripto/basicos.py`

```python
import base64, hashlib, hmac

codificado = base64.b64encode(b"clave-del-banco").decode()
print("Base64:", codificado, "->", base64.b64decode(codificado).decode(), "(sin ninguna clave)")

a, b = (hashlib.sha256(t).hexdigest() for t in (b"pagar 500", b"pagar 501"))
iguales = sum(x == y for x, y in zip(a, b))
print(f"SHA-256 de dos textos casi iguales: coinciden {iguales} de 64 símbolos")

clave = b"clave-compartida-de-laboratorio"
sello = hmac.new(clave, b"pagar 500 a ana", hashlib.sha256).hexdigest()
def valido(mensaje): # compare_digest tarda lo mismo acierte o no: no da pistas por el tiempo
    return hmac.compare_digest(sello, hmac.new(clave, mensaje, hashlib.sha256).hexdigest())
print("mensaje original:", valido(b"pagar 500 a ana"), "· alterado:", valido(b"pagar 900 a ana"))
```

```bash
cd cripto && python3 -m venv .venv && .venv/bin/pip install --quiet --disable-pip-version-check cryptography==51.0.1
python3 basicos.py
```

```salida
Base64: Y2xhdmUtZGVsLWJhbmNv -> clave-del-banco (sin ninguna clave)
SHA-256 de dos textos casi iguales: coinciden 4 de 64 símbolos
mensaje original: True · alterado: False
```

Cambiar un solo dígito cambia casi toda la huella. Las pocas coincidencias son azar: con 16 símbolos posibles se esperan unas cuatro de 64.

**Ejemplo 2 · Cuánto cuesta probar una contraseña**

`cripto/contrasenas.py`

```python
import hashlib, hmac, os, time

def por_segundo(f):
    n, inicio = 0, time.perf_counter()
    while time.perf_counter() - inicio < 1:
        f(); n += 1
    return n

def guardar(clave):
    sal = os.urandom(16)                                   # distinta para cada usuario
    return sal, hashlib.scrypt(clave.encode(), salt=sal, n=2**15, r=8, p=1, maxmem=2**26)

def comprobar(clave, registro):
    sal, esperado = registro
    return hmac.compare_digest(esperado, hashlib.scrypt(clave.encode(), salt=sal, n=2**15, r=8, p=1, maxmem=2**26))

rapido = por_segundo(lambda: hashlib.sha256(b"sal" + b"candidata").digest())
lento = por_segundo(lambda: guardar("candidata"))
print("SHA-256 permite más de 100 000 intentos por segundo:", rapido > 100_000)
print("scrypt permite menos de 100 intentos por segundo:", lento < 100)

ana, luis = guardar("Sol-2026"), guardar("Sol-2026")
print("misma contraseña, mismo registro:", ana[1] == luis[1])
print("clave correcta:", comprobar("Sol-2026", ana), "· incorrecta:", comprobar("sol-2026", ana))
```

```bash
python3 contrasenas.py
```

```salida
SHA-256 permite más de 100 000 intentos por segundo: True
scrypt permite menos de 100 intentos por segundo: True
misma contraseña, mismo registro: False
clave correcta: True · incorrecta: False
```

Son miles de veces más trabajo por intento, y eso en un solo núcleo: con SHA-256, una tarjeta gráfica llega a miles de millones. Para la persona que entra, unas décimas de segundo no se notan.

| Necesitas | Usa | No uses |
|---|---|---|
| Comprobar un archivo | SHA-256 | MD5 o SHA-1: ya se fabrican choques |
| Guardar contraseñas | Argon2id o scrypt con sal | SHA-256 directo, ni cifrarlas |
| Sellar un mensaje entre dos | HMAC-SHA256 | Pegar la clave al texto y resumir |
| Ocultar un dato | AES-GCM | Base64 |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. El mensaje alterado debe dar `False`.
2. Ejecuta el Ejemplo 2. Los dos usuarios con la misma contraseña deben tener registros distintos.
3. Rompe y comprueba: cambia `os.urandom(16)` por `b"igual-para-todos"`. Ahora `mismo registro` da `True`: con romper una contraseña caen todas las iguales. Restaura el valor.

**Si no ves eso:** si `scrypt` da error de memoria, tu versión de OpenSSL pide más: sube `maxmem`. Si tu equipo es muy rápido y pasa de 100 intentos, sube `n` a `2**16`.

### Tema 2: Cifrar y detectar cambios con AES-GCM · Intermedio · 45 min

#### Explicación

El cifrado **simétrico** usa la misma clave para cerrar y abrir. AES es el estándar. El **modo** es la forma de aplicarlo, y elegirlo mal arruina un algoritmo perfecto.

**Para qué sirve:** guardar respaldos, archivos o campos sensibles de modo que robarlos no sirva de nada.

**Cómo se hace:** con AES en modo **GCM**, que cifra y además sella. Recibe la clave, un número de un solo uso (**nonce**), el mensaje y, si quieres, datos visibles que no se cifran pero sí se protegen.

**Por qué funciona:** GCM agrega una etiqueta que depende de cada byte. Si algo cambia, descifrar falla en lugar de devolver basura que parezca válida. Tiene una condición estricta: **nunca** repetir el nonce con la misma clave, porque eso revela la relación entre los mensajes.

#### Ejemplos

```animacion
ciber4-aes
```

**Ejemplo 1 · Cifra, y descubre si lo tocaron**

`cripto/sobre.py`

```python
import os
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

clave = AESGCM.generate_key(bit_length=256)      # en producción: un gestor de secretos, nunca el código
def cerrar(texto, etiqueta):
    nonce = os.urandom(12)                        # nuevo en cada mensaje; no es secreto
    return nonce + AESGCM(clave).encrypt(nonce, texto.encode(), etiqueta.encode())
def abrir(sobre, etiqueta):
    try:
        return AESGCM(clave).decrypt(sobre[:12], sobre[12:], etiqueta.encode()).decode()
    except InvalidTag:
        return "RECHAZADO: el contenido o la etiqueta cambiaron"

sobre = cerrar("salario: 4 000 000", "empleado=ana")
print("se lee 'salario' en el sobre:", b"salario" in sobre)
print("original:", abrir(sobre, "empleado=ana"))
tocado = bytearray(sobre); tocado[20] ^= 1        # cambia UN bit
print("un bit cambiado:", abrir(bytes(tocado), "empleado=ana"))
print("copiado a otra ficha:", abrir(sobre, "empleado=luis"))
```

```bash
.venv/bin/python sobre.py
```

```salida
se lee 'salario' en el sobre: False
original: salario: 4 000 000
un bit cambiado: RECHAZADO: el contenido o la etiqueta cambiaron
copiado a otra ficha: RECHAZADO: el contenido o la etiqueta cambiaron
```

El último caso es sutil. Nadie abrió el sobre: lo movieron de la ficha de `ana` a la de `luis`. Como la etiqueta forma parte del sello, también se descubre.

**Ejemplo 2 · Rompe y comprueba: dos errores clásicos**

`cripto/errores.py`

```python
import os
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

clave = AESGCM.generate_key(256)

# Error 1: modo ECB. Bloques iguales producen cifrados iguales
c = Cipher(algorithms.AES(clave), modes.ECB()).encryptor()
cifrado = c.update(b"PAGO APROBADO..." * 3 + b"PAGO RECHAZADO..") + c.finalize()
bloques = [cifrado[i:i + 16] for i in range(0, 64, 16)]
print("ECB, bloques repetidos a la vista:", [bloques.index(b) + 1 for b in bloques])

# Error 2: repetir el nonce. Al combinar los dos cifrados, la clave se cancela
nonce = os.urandom(12)
a, b = b"transferir 00100", b"transferir 99100"
ca, cb = AESGCM(clave).encrypt(nonce, a, None), AESGCM(clave).encrypt(nonce, b, None)
diferencia = bytes(x ^ y for x, y in zip(ca[:16], cb[:16]))
print("nonce repetido, posiciones donde los mensajes difieren:", [i for i, d in enumerate(diferencia) if d])
```

```bash
.venv/bin/python errores.py
```

```salida
ECB, bloques repetidos a la vista: [1, 1, 1, 4]
nonce repetido, posiciones donde los mensajes difieren: [11, 12]
```

Sin conocer la clave, un observador sabe qué pagos son iguales y en qué posiciones cambian dos transferencias. AES no se rompió: lo usaron mal.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Nonce nuevo | Hace distinto cada cifrado | Los mensajes se comparan entre sí |
| Etiqueta de autenticación | Detecta cualquier cambio | Se altera sin que nadie lo note |
| Datos asociados | Atan el sobre a su lugar | Se mueve de una ficha a otra |
| Clave fuera del código | Se puede cambiar y restringir | Quien lee el repositorio lo descifra todo |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Solo el original debe abrirse.
2. Ejecuta el Ejemplo 2. ECB debe mostrar `[1, 1, 1, 4]`.
3. En `errores.py` usa un nonce distinto para cada mensaje: las diferencias pasan a ocupar casi todas las posiciones y dejan de decir algo.

**Si no ves eso:** si Python no encuentra `cryptography`, usa `.venv/bin/python` y no el del sistema.

### Tema 3: Llaves públicas: firmar y dar identidad · Intermedio · 50 min

#### Explicación

El cifrado simétrico deja un problema: ¿cómo le entregas la clave a alguien lejano? La criptografía **asimétrica** usa dos llaves unidas. La **privada** no sale de tu equipo; la **pública** se reparte sin riesgo.

**Para qué sirve:** firmar programas, documentos y accesos SSH, y sostener HTTPS. Una firma prueba quién lo hizo y que nadie lo cambió.

**Cómo se hace:** se firma con la privada y cualquiera comprueba con la pública. **Ed25519** es la opción moderna: llaves cortas y pocas formas de equivocarse. Para cifrar mucho contenido se combinan: lo asimétrico acuerda una clave y AES hace el resto.

**Por qué funciona:** obtener la privada a partir de la pública exige un cálculo que hoy nadie puede completar. La diferencia con HMAC es importante: allí los dos comparten la clave, así que cualquiera pudo sellar; con una firma, solo uno pudo.

#### Ejemplos

```animacion
ciber4-firmas
```

**Ejemplo 1 · Firma un documento con OpenSSL**

```bash
printf 'Contrato: pagar 500 el 30 de enero\n' > contrato.txt
openssl genpkey -algorithm ed25519 -out privada.pem 2> /dev/null && chmod 600 privada.pem
openssl pkey -in privada.pem -pubout -out publica.pem
openssl pkeyutl -sign -inkey privada.pem -rawin -in contrato.txt -out contrato.firma
openssl pkeyutl -verify -pubin -inkey publica.pem -rawin -in contrato.txt -sigfile contrato.firma
sed 's/500/900/' contrato.txt > alterado.txt
openssl pkeyutl -verify -pubin -inkey publica.pem -rawin -in alterado.txt -sigfile contrato.firma 2> /dev/null || true
wc -c < contrato.firma | tr -d ' '
```

```salida
Signature Verified Successfully
Signature Verification Failure
64
```

La firma ocupa 64 bytes, sin importar el tamaño del documento.

**Ejemplo 2 · Pero, ¿de quién es esa llave pública?**

Una llave pública no dice a quién pertenece. Un **certificado** lo resuelve: una autoridad firma la unión entre un nombre y una llave.

`cripto/autoridad.sh`

```bash
#!/bin/bash
# Una autoridad emite un certificado para «tienda» y un impostor fabrica el suyo
set -e
openssl req -x509 -newkey ed25519 -nodes -days 30 -subj '/CN=Autoridad Aurora' -keyout ca.key -out ca.crt 2> /dev/null
openssl req -newkey ed25519 -nodes -subj '/CN=tienda' -keyout tienda.key -out tienda.csr 2> /dev/null
openssl x509 -req -in tienda.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 7 -out tienda.crt 2> /dev/null
openssl req -x509 -newkey ed25519 -nodes -days 30 -subj '/CN=tienda' -keyout falsa.key -out falsa.crt 2> /dev/null
```

```bash
bash autoridad.sh
for c in tienda falsa; do echo "$c.crt dice ser: $(openssl x509 -in $c.crt -noout -subject)"; done
openssl verify -CAfile ca.crt tienda.crt
openssl verify -CAfile ca.crt falsa.crt 2>&1 | grep -oE 'self-signed certificate|verification failed' | head -1
```

```salida
tienda.crt dice ser: subject=CN = tienda
falsa.crt dice ser: subject=CN = tienda
tienda.crt: OK
self-signed certificate
```

Los dos certificados dicen lo mismo. Solo uno tiene la firma de la autoridad, y eso es lo que comprueba el candado del navegador.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Llave privada con permiso 600 | Es tu identidad | Quien la copie firma como tú |
| Firma | Prueba autor e integridad | Un documento cambiado parece bueno |
| Autoridad | Une nombre y llave | Cualquiera dice ser la tienda |
| Vencimiento corto | Limita una llave robada | Sirve durante años |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver `Signature Verified Successfully` y luego el fallo.
2. Ejecuta el Ejemplo 2. `tienda.crt` da `OK` y `falsa.crt`, no.
3. Rompe y comprueba: verifica la firma del contrato con otra llave pública, por ejemplo `openssl pkey -in falsa.key -pubout -out otra.pem`. Falla aunque el documento esté intacto: la firma pertenece a una sola llave.

**Si no ves eso:** en macOS el `openssl` del sistema es LibreSSL y no admite estas opciones con Ed25519. Instala el de Homebrew con `brew install openssl` y úsalo desde `$(brew --prefix openssl)/bin/openssl`.

**Lo que viene:** los computadores cuánticos amenazan a RSA y a las curvas elípticas, no a AES-256 ni a SHA-256. NIST ya publicó reemplazos (ML-KEM para acordar claves y ML-DSA para firmar) y muchos navegadores y SSH ya combinan los dos mundos.

**Para ir más allá:** [Guardar contraseñas (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [cryptography](https://cryptography.io/en/latest/) · [Criptografía poscuántica (NIST)](https://csrc.nist.gov/projects/post-quantum-cryptography) · [Ed25519 (RFC 8032)](https://www.rfc-editor.org/rfc/rfc8032)

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cy4-sha
pregunta: ¿Cuántos bits tiene la salida (digest) de SHA-256?
respuesta: 256
unidad: bits
tolerancia: 0
pista: El número va en el nombre del algoritmo.
paso: SHA-256 produce siempre un resumen de longitud fija.
paso: Esa longitud es de 256 bits (64 caracteres hexadecimales).
```

```practica
id: cy4-contrasenas
pregunta: ¿Por qué no se guardan contraseñas con SHA-256, aunque lleve sal?
opciones:
- Porque se puede revertir
- [x] Porque es muy rápido y permite probar millones de candidatas por segundo
- Porque ocupa mucho espacio
- Porque necesita internet
pista: Piensa en quien roba la base de datos.
paso: SHA-256 no se revierte, pero se puede probar candidata por candidata.
paso: Una función lenta como scrypt o Argon2id encarece cada intento.
```

```practica
id: cy4-firma
pregunta: Necesitas demostrar ante un tercero quién aprobó un documento. ¿Qué usas?
opciones:
- HMAC con una clave compartida
- Base64
- [x] Una firma digital con llave privada
- AES-GCM
pista: ¿Cuántas personas pudieron producir la prueba?
paso: Con HMAC, cualquiera de los que comparten la clave pudo sellar.
paso: La llave privada la tiene una sola persona.
```
