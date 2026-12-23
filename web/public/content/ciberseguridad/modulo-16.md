# Módulo 16: Seguridad en la nube y en contenedores

**Vienes de:** [Módulo 15: OWASP Top 10 en profundidad](/curso/ciberseguridad/15).

**Sigues con:** [Módulo 17: Respuesta a incidentes, informática forense y Capstone Purple Team](/curso/ciberseguridad/17).

La mayoría de las aplicaciones hoy no viven en un servidor físico, sino en la **nube** y dentro de **contenedores**. Eso cambia la superficie de ataque: ya no te preocupan tanto los puertos de una máquina como los **permisos IAM**, los **buckets** mal expuestos y las **imágenes** de contenedor con vulnerabilidades o secretos dentro. Varias categorías del OWASP Top 10 reaparecen aquí a otra escala.

## Aprende construyendo

### Tema 1: Nube: identidad, mínimo privilegio y exposición · Avanzado · 40 min

#### Objetivos
Al terminar sabrás:
- por qué en la nube la identidad (IAM) es el nuevo perímetro.
- reconocer los errores clásicos: buckets públicos, políticas con `*`, credenciales embebidas.
- aplicar **mínimo privilegio** a una política.

#### Cómo funciona

```mermaid
flowchart TD
  U["Identidad (usuario/rol)"] --> P["Política IAM"]
  P -->|"Allow acción sobre recurso"| R["Recurso (bucket, BD, cola)"]
  BAD["Política con Action:* Resource:*"] -.->|"demasiado permiso"| R
```

En la nube no hay un muro alrededor del centro de datos: cualquier recurso puede ser accesible desde internet, y lo que decide quién entra es la **política de identidad** (IAM). El error más común es dar más permisos de los necesarios: una política con `Action: "*"` y `Resource: "*"` convierte una credencial filtrada en control total. **Mínimo privilegio** significa conceder solo la acción concreta sobre el recurso concreto.

#### Conceptos clave
- **IAM (gestión de identidad y acceso):** quién (identidad) puede hacer qué (acción) sobre qué (recurso).
- **Mínimo privilegio:** otorgar el permiso más estrecho que deja funcionar la tarea; nada más.
- **Exposición por configuración:** un bucket o una base accesibles públicamente por un ajuste mal puesto (eco de A02:2025 del Top 10).

#### Implementación paso a paso

```json
// MAL: una credencial filtrada con esto puede todo
{ "Effect": "Allow", "Action": "*", "Resource": "*" }

// BIEN: mínimo privilegio, solo leer un bucket concreto
{
  "Effect": "Allow",
  "Action": ["s3:GetObject"],
  "Resource": "arn:aws:s3:::facturas-aurora/*"
}
```

```text
Revisión: la política BIEN solo permite leer objetos del bucket facturas-aurora.
Si su credencial se filtra, el atacante no puede borrar, escribir ni tocar otros recursos.
```

#### Ejercicio verificable 1
Toma una política con `Action:*`/`Resource:*` y reescríbela a mínimo privilegio para un caso concreto ("un servicio que solo lee de una cola"). El entregable es la política estrecha + una frase de qué ya NO puede hacer una credencial filtrada con ella. Esa reducción de daño es el objetivo de IAM bien hecho.

### Tema 2: Contenedores: imágenes, secretos y superficie · Avanzado · 35 min

#### Objetivos
Al terminar sabrás:
- por qué una imagen de contenedor puede traer vulnerabilidades y secretos.
- escanear una imagen y no incrustar secretos en ella.
- reducir la superficie: usuario no-root e imagen base mínima.

#### Cómo funciona

```mermaid
flowchart LR
  IMG["Imagen base (p. ej. node:slim)"] --> APP["+ tu app"]
  APP --> SCAN{"escaneo de vulnerabilidades"}
  SCAN -->|"CVE críticas"| FIX["actualizar base / dependencias"]
  SCAN -->|"limpia"| RUN["ejecutar como usuario no-root"]
```

Un contenedor hereda todo lo que trae su **imagen base**: si la base tiene librerías con CVE conocidas, tu app las arrastra. Además, es fácil (y peligroso) dejar **secretos** —claves, tokens— incrustados en capas de la imagen, donde cualquiera que la descargue los ve. Dos defensas clave: **escanear** la imagen en busca de CVE antes de publicarla, y ejecutar el proceso como **usuario no-root** para que, si lo comprometen, no sea administrador del contenedor.

#### Conceptos clave
- **CVE:** identificador público de una vulnerabilidad conocida; el escáner cruza las librerías de la imagen con esa base de datos.
- **Secreto en imagen:** credencial copiada a una capa; queda en el historial de la imagen aunque la "borres" después. Los secretos van por variables/gestor de secretos en ejecución, no dentro de la imagen.
- **Superficie mínima:** imagen base pequeña + usuario no-root + solo lo necesario instalado.

#### Implementación paso a paso

```bash
# Escanear una imagen por vulnerabilidades conocidas (CVE)
trivy image facturas-aurora:1.0

# En el Dockerfile: no correr como root
#   RUN adduser --system app
#   USER app
# y NUNCA copiar secretos:
#   (mal)  COPY .env /app/.env
#   (bien) pasar la clave como variable en ejecución / gestor de secretos
```

El reporte agrupa los hallazgos por componente. En cada fila fíjate en la severidad (`CRITICAL`, `HIGH`…), la versión instalada y la versión que lo corrige. Empieza por los críticos que ya tienen corrección: casi siempre basta con actualizar la imagen base y reconstruir.

> **Nota:** este escaneo no se ha ejecutado para la lección, por eso no se muestra una salida. Necesitas `trivy` instalado, una imagen tuya en lugar de `facturas-aurora:1.0` y conexión para descargar la base de vulnerabilidades. El resultado cambia con el tiempo porque se publican CVE nuevos.

#### Ejercicio verificable 2
Sobre un Dockerfile cualquiera, verifica tres cosas y corrige las que fallen: (1) ¿define `USER` no-root?, (2) ¿copia algún `.env` o clave dentro de la imagen?, (3) ¿usa una base mínima (`-slim`/`-alpine`) en vez de una completa? El entregable es el Dockerfile corregido con esos tres puntos resueltos.

## Qué sigue

En el **Módulo 17** cierras el curso con la respuesta a incidentes, la informática forense y el Capstone Purple Team, ya con el panorama completo: aplicación (Top 10), nube y contenedores.

## Práctica rápida

Comprueba lo esencial de este capítulo:

```practica
id: cy16-shared
pregunta: En la nube, el modelo de responsabilidad compartida significa que:
opciones:
- El proveedor se encarga de toda la seguridad
- [x] Tú aseguras tu configuración y datos; el proveedor, la infraestructura
- La seguridad es opcional
- El cliente asegura también el hardware físico
pista: Cada parte protege una capa distinta.
paso: El proveedor protege el hardware y la plataforma base.
paso: El cliente es responsable de su configuración, identidades y datos.
```
