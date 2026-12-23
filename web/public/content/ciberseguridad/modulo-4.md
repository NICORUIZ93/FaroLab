# Módulo 4: Criptografía aplicada: hashes SHA-256, cifrado simétrico/asimétrico y firmas
**Vienes de:** [Módulo 3: Python para ciberseguridad: tu primera caja de herramientas](/curso/ciberseguridad/3).

**Sigues con:** [Módulo 5: Preparación de un pentest profesional: alcance, reglas y laboratorio víctima](/curso/ciberseguridad/5).

## Objetivos de aprendizaje
- Comprobar el efecto avalancha de un hash SHA-256 y su uso en integridad y forense.
- Demostrar por qué Base64 es solo codificación (reversible sin clave) y nunca seguridad.
- Diferenciar cifrado simétrico (AES-GCM), asimétrico (RSA/Ed25519) y códigos HMAC.

## Aprende construyendo

### Tema 1: SHA-256, Base64 (falsa seguridad), HMAC y clave simétrica vs asimétrica · Básico · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

**Problema real:** Un error clásico en equipos junior es "ocultar" credenciales en Base64 o guardar contraseñas con MD5/SHA-256 puro sin sal ni factor de coste.

**Modelo mental:** **Base64** es escribir en clave Morse (cualquiera lo traduce). **Hash (SHA-256)** es una huella digital de una sola vía. **Cifrado (AES)** es una caja fuerte con llave. **Asimétrico (RSA/Ed25519)** es un buzón: cualquiera mete sobres con la clave pública, pero solo el dueño abre con la clave privada.

#### Cómo funciona

Un cambio mínimo de un carácter en un archivo transforma por completo su hash SHA-256 (efecto avalancha). Para contraseñas de usuarios se usan funciones lentas con sal (`Argon2id`, `scrypt` o `PBKDF2`), y para autenticar mensajes con clave compartida se usa **HMAC-SHA256**.

```mermaid
flowchart LR
  Data["Dato original"] --> B64["Base64: reversible SIN clave (NO es seguridad)"]
  Data --> Hash["SHA-256: irreversible (integridad / evidencia)"]
  Data --> AES["AES-GCM: reversible CON clave secreta (confidencialidad)"]
```

| Técnica | ¿Reversible? | ¿Usa clave? | Uso correcto |
|---|---|---|---|
| **Base64** | Sí, cualquiera | No | Transportar bytes en texto (JWT, emails) |
| **SHA-256** | No | No | Verificar integridad de archivos y evidencias |
| **HMAC-SHA256** | No | Sí (secreta) | Firmar webhooks y detectar manipulación |
| **AES-256-GCM** | Sí | Sí (simétrica) | Cifrar discos, respaldos y tráfico de sesión |
| **RSA / Ed25519** | Según operación | Pública + Privada | Intercambio de claves TLS y firmas digitales |

> **Trampa común:** Usar SHA-256 directo para almacenar contraseñas de usuarios: una GPU moderna calcula miles de millones de SHA-256 por segundo; usa `scrypt` o `Argon2id`.

#### Conceptos clave
- **Efecto avalancha:** Propiedad criptográfica donde un cambio mínimo en la entrada cambia radicalmente el hash de salida.
- **HMAC:** Código de autenticación de mensajes que combina una función hash con una clave secreta.

#### Míralo en vivo

```animacion
ciber4-cripto
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Crea y ejecuta `src/cripto_demo.py` (Casos reales SHA-256, Base64 y HMAC):**
```bash
cd ~/labs/ciberseguridad/aurora-cyber
cat << 'EOF' > src/cripto_demo.py
import base64, hashlib, hmac

for texto in ["hola", "Hola"]:
    h = hashlib.sha256(texto.encode()).hexdigest()
    print(f"SHA-256('{texto}') = {h}")

secreto = "MiClaveSuperSecreta"
b64 = base64.b64encode(secreto.encode()).decode()
print(f"Base64: {b64} -> revertido sin clave: {base64.b64decode(b64).decode()}")

clave = b"clave-compartida-lab"
firma = hmac.new(clave, b"transferencia=500", hashlib.sha256).hexdigest()
ok = hmac.compare_digest(firma, hmac.new(clave, b"transferencia=500", hashlib.sha256).hexdigest())
print(f"HMAC válido: {ok} | firma={firma[:24]}...")
EOF
python3 src/cripto_demo.py
```

#### Ejercicio verificable 1

Ejecuta `python3 src/cripto_demo.py`. ¿Qué sucede con `ok` si alguien altera `transferencia=500` a `transferencia=900` sin conocer `clave`?

**Respuesta esperada:** `hmac.compare_digest()` devuelve `False` porque el HMAC cambia por completo y el atacante no puede recalcularlo sin la clave secreta.

</details>

### Tema 2: Ejercicios prácticos Red Team / Blue Team · Aplicación · 25 min

## Bibliografía recomendada para profundizar
- **Criptografía** — Cap. 1–4 (Funciones hash, cifrado simétrico, clave pública y firmas digitales).
- **El Libro Blanco del Hacker (2ª ed.)** — Pablo Gutiérrez Salazar, Cap. 4 (Criptografía aplicada).

## Práctica rápida

Comprueba lo esencial de este capítulo:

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
