# Módulo 0: Producto, operación y alcance

**Sigues con:** [Módulo 1: Dominio y contrato de la API](/curso/farologistica-360/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#java)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este proyecto integra **Java** (backend) y **Dart/Flutter** (app). El código va en VS Code o IntelliJ, en archivos `.java` y `.dart`. Lo que debes instalar está más abajo en este módulo.


> **Avance del proyecto: 0 % → 10 %** — Partes de una carpeta vacía, preparas todas las herramientas en tu equipo, creas el espacio de trabajo Gradle y dejas lista la máquina de estados del pedido (`EstadoPedido`).

### Tema 1: Personas usuarias y límites de acceso · Fundamentos · 25 min

#### Explicación

Imagina una empresa real de domicilios con una central de despacho y mensajeros en moto. Si cualquiera pudiera entrar al sistema y cambiar pedidos ajenos, sería un caos. Este proyecto construye ese sistema completo desde cero, paso a paso, incluso si nunca has armado una aplicación entera.

Antes de tocar una sola línea de código, ubica las cuatro piezas básicas que vas a construir a lo largo del curso:

- **Backend (Java + Spring Boot):** el cerebro del sistema que corre en un servidor, guarda datos y decide quién tiene permiso para hacer qué.
- **Base de datos (PostgreSQL):** el archivador permanente donde se guardan pedidos, cambios de estado y evidencias.
- **Frontend web (Angular) y app móvil (Flutter):** las pantallas visuales que usan las personas desde el navegador o el celular.
- **Identidad (Keycloak) y nube local (Floci):** el guardia que verifica usuarios y el simulador gratuito de almacenamiento de fotos y colas.

En **FaroLogística 360** conviven dos perfiles con permisos opuestos. **Operaciones** (`ana`) crea pedidos nuevos, consulta únicamente los propios y asigna un conductor disponible. El **conductor** (`bruno`) consulta solo su ruta asignada, registra cambios de estado en ruta y sube evidencias fotográficas.

Nunca dependas de ocultar botones en Angular o Flutter para proteger acciones. En una arquitectura segura, **cada petición HTTP se autoriza en el servidor** verificando firma JWT, scopes y pertenencia del recurso.

Por eso el identificador del conductor jamás se envía como parámetro editable (`?conductorId=1`). El backend lo extrae únicamente del claim firmado `conductor_id` dentro del token emitido por Keycloak.

**Conceptos nuevos que usarás desde hoy:**
- **JWT (JSON Web Token):** credencial digital firmada por Keycloak que prueba quién eres (`sub`) y qué permisos tienes (`scope`).
- **Claim:** dato firmado dentro del JWT; en nuestro caso `conductor_id: "1"` identifica a `bruno` sin que pueda falsificarlo.
- **Scope:** permiso fino incluido en el token (`pedidos:read` para consultar y `pedidos:write` para crear o modificar).
- **Gradle Wrapper (`./gradlew`):** pequeño script que descarga la versión exacta de Gradle (`9.9.4`) para que el proyecto compile igual en cualquier equipo.

#### Ejemplos

**Recorrido interactivo — prepara y verifica el entorno paso a paso:**

```animacion
fl00-arranque
```

```pasos
titulo: Cómo arranca FaroLogística 360 en 4 pasos claros
paso: Verifica tus 5 herramientas locales (Java 25, Node 22, Docker Compose, Flutter y AWS CLI) antes de crear carpetas.
paso: Crea el proyecto multi-módulo Gradle con conductores-service y pedidos-service en settings.gradle.
paso: Reserva un puerto local único por componente (:4300 Angular, :8081 Pedidos, :8082 Conductores mTLS, :8180 Keycloak y :4566 Floci).
paso: Mantén el 100 % del laboratorio en Docker local con costo $0; AWS queda solo como guía opcional al final.
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `JavaLanguageVersion.of(25)` | Fija una sola versión de JDK para todos los alumnos y CI | Gradle falla o compila distinto según la máquina |
| `settings.gradle` multi-módulo | Compila `pedidos-service` y `conductores-service` juntos | Cada microservicio quedaría desconectado y sin pruebas unificadas |
| Puertos locales fijos (`:4300`, `:8081`, `:8082`, `:8180`, `:4566`) | Evita choques entre Angular, APIs, Keycloak y Floci | Errores `Address already in use` y CORS rotos |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    Ops[Operaciones: ana] -->|POST /pedidos y PUT conductor| API[Pedidos API :8081]
    Driver[Conductor: bruno] -->|GET /pedidos/asignados| API
    API -->|valida JWT, scope y dueño/claim| DB[(PostgreSQL)]
    API -->|mTLS + JWT relay| Conductores[Conductores API :8082]
```

**Paso 1 — Crear desde cero la carpeta raíz y subcarpetas del proyecto**

Si es tu primera vez usando la **terminal** (Consola en Windows/WSL, Terminal en macOS/Linux): una terminal es una ventana donde das órdenes escritas a tu computador. `mkdir` significa *make directory* (crear carpeta) y `cd` significa *change directory* (entrar a una carpeta).

Empieza en un directorio vacío y crea la jerarquía completa de paquetes Java (`pedidos-service` y `conductores-service`), identidad, scripts y clientes:

```bash
mkdir -p farologistica-360/pedidos-service/src/{main/{java/co/reparto/pedidos/{conductor,config,evidencia,pedido,seguridad},resources},test/{java/co/reparto/pedidos,resources}}
mkdir -p farologistica-360/conductores-service/src/{main/{java/co/reparto/conductores/{conductor,seguridad},resources},test/java/co/reparto/conductores}
mkdir -p farologistica-360/{keycloak,scripts,mobile}
cd farologistica-360
```

**Paso 2 — Crear `settings.gradle.kts`, `build.gradle.kts` y el Wrapper de Gradle**

En la raíz de `farologistica-360/` declara ambos microservicios dentro del mismo build multi-proyecto y fija Spring Boot `4.2.0`:

```kotlin
// settings.gradle.kts
rootProject.name = "reparto-ms"

include("pedidos-service", "conductores-service")
```

```kotlin
// build.gradle.kts
plugins {
    id("org.springframework.boot") version "4.2.0" apply false
    id("io.spring.dependency-management") version "1.1.7" apply false
}
```

Genera el wrapper con Gradle (`9.9.4`) para que cualquier estudiante compile con `./gradlew` sin depender de instalaciones globales:

```bash
gradle wrapper --gradle-version 9.9.4
```

**Línea por línea — qué acabas de crear:**

- `mkdir -p ...`: el indicador `-p` crea toda la ruta de subcarpetas de una sola vez sin fallar si alguna carpeta intermedia no existe.
- `settings.gradle.kts`: le indica a Gradle que este repositorio agrupa dos aplicaciones Java independientes (`pedidos-service` y `conductores-service`) bajo un mismo comando `./gradlew`.
- `apply false` en `build.gradle.kts`: fija la versión de Spring Boot (`4.2.0`) en un solo lugar, pero deja que cada subproyecto decida cuándo activarla.
- `gradle wrapper`: genera `gradlew` (macOS/Linux) y `gradlew.bat` (Windows) para que nadie dependa de la versión global de Gradle instalada en su máquina.

![Flujo de una entrega de última milla](./figures/flujo-ultimo-km.svg)

```salida
farologistica-360/
├── build.gradle.kts
├── settings.gradle.kts
├── gradlew
├── gradlew.bat
├── gradle/wrapper/gradle-wrapper.properties
├── pedidos-service/
├── conductores-service/
├── keycloak/
├── scripts/
└── mobile/
```

#### Comprueba que funciona

1. Ejecuta `ls -la` en `farologistica-360/` y confirma la presencia de `settings.gradle.kts`, `build.gradle.kts`, `gradlew` y las subcarpetas de ambos servicios.
2. Verifica que tienes clara la frontera de identidad: `ana` es dueña de los pedidos que crea; `bruno` lleva `conductor_id=1` firmado en su JWT.
3. Si `gradle wrapper` no está instalado globalmente, puedes crear `gradle/wrapper/` instalando Gradle una vez con Homebrew, SDKMAN o Chocolatey y luego usar siempre `./gradlew`.

### Tema 2: Ciclo de vida de un pedido · Fundamentos · 25 min

#### Explicación

Piensa en un juego de mesa con casillas numeradas: no puedes saltar de la salida a la meta sin recorrer el camino. En logística ocurre igual: un pedido recorre cinco estados (`CREADO`, `ASIGNADO`, `EN_RUTA`, `ENTREGADO` e `INCIDENCIA`) siguiendo reglas estrictas.

Si un error de red o una persona intentara marcar `ENTREGADO` un pedido que todavía está `CREADO` (sin conductor asignado), el sistema debe bloquearlo de inmediato. Para lograrlo programamos una **máquina de estados finita** dentro de Java.

- `package co.reparto.pedidos.pedido;`: indica en qué carpeta lógica vive el archivo, como la dirección postal de una clase Java.
- `public enum`: crea una lista cerrada de opciones válidas; así es imposible escribir mal un estado por error de teclado.
- `public boolean permite(...)`: función que responde `true` (sí se puede) o `false` (prohibido) al comparar el estado actual con el siguiente.

Tanto Angular como Flutter replican estas transiciones para ofrecer únicamente botones válidos, pero el backend conserva la autoridad absoluta.

**Conceptos nuevos en este tema:**
- **Máquina de estados finita:** conjunto cerrado de estados y flechas válidas; si una transición no está en la lista, el código la rechaza.
- **Excepción de dominio:** clase propia (`TransicionPedidoInvalidaException`) que expresa una regla del negocio rota, separada de errores técnicos de red o base de datos.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
stateDiagram-v2
    [*] --> CREADO
    CREADO --> ASIGNADO: asignar conductor
    ASIGNADO --> EN_RUTA: iniciar ruta
    EN_RUTA --> ENTREGADO: cerrar entrega
    EN_RUTA --> INCIDENCIA: reportar novedad
    INCIDENCIA --> EN_RUTA: reanudar ruta
    ENTREGADO --> [*]
```

**Archivo completo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/EstadoPedido.java`**

```java
package co.reparto.pedidos.pedido;

public enum EstadoPedido {
    // Máquina de estados cerrada: solo transiciones autorizadas desde cada paso del reparto
    CREADO,
    ASIGNADO,
    EN_RUTA,
    ENTREGADO,
    INCIDENCIA;

    public boolean permite(EstadoPedido siguiente) {
        return switch (this) {
            case ASIGNADO -> siguiente == EN_RUTA;
            case EN_RUTA -> siguiente == ENTREGADO || siguiente == INCIDENCIA;
            case INCIDENCIA -> siguiente == EN_RUTA;
            case CREADO, ENTREGADO -> false;
        };
    }
}
```

**Archivo completo — `pedidos-service/src/main/java/co/reparto/pedidos/pedido/TransicionPedidoInvalidaException.java`**

```java
package co.reparto.pedidos.pedido;

public class TransicionPedidoInvalidaException extends RuntimeException {

    // Excepción de dominio que PedidoExceptionHandler traduce luego a HTTP 409 Conflict
    public TransicionPedidoInvalidaException(EstadoPedido actual, EstadoPedido siguiente) {
        super("Transición no permitida: " + actual + " -> " + siguiente);
    }
}
```

**Línea por línea — cómo funciona la máquina de estados:**

- `enum EstadoPedido`: restringe el campo `estado` a exactamente 5 valores válidos; el compilador impide escribir estados inventados como `"ENVIADO"`.
- `switch (this)` (Java 25): evalúa el estado actual y devuelve `true` solo si `siguiente` coincide con una flecha válida (`ASIGNADO -> EN_RUTA`, `EN_RUTA -> ENTREGADO | INCIDENCIA`, `INCIDENCIA -> EN_RUTA`).
- `case CREADO, ENTREGADO -> false`: un pedido `CREADO` no puede saltar directo a ruta sin pasar por `asignar(...)`, y un pedido `ENTREGADO` es estado final cerrado.
- `extends RuntimeException`: permite abortar la transacción en Spring y traducir el error a `409 Conflict` en el Módulo 1.

```salida
CREADO.permite(ENTREGADO)     -> false
ASIGNADO.permite(EN_RUTA)     -> true
EN_RUTA.permite(INCIDENCIA)   -> true
INCIDENCIA.permite(EN_RUTA)   -> true
ENTREGADO.permite(INCIDENCIA) -> false
```

#### Comprueba que funciona

1. Confirma que ambos archivos están exactamente bajo `pedidos-service/src/main/java/co/reparto/pedidos/pedido/` con el paquete `package co.reparto.pedidos.pedido;`.
2. Traza qué ocurre si un conductor intenta volver de `ENTREGADO` a `EN_RUTA`: `permite(...)` retorna `false` y la entidad lanzará `TransicionPedidoInvalidaException`.
3. Si tu IDE marca error de sintaxis en `switch`, revisa que el SDK del proyecto sea **Java 25** (el `switch` con flechas está disponible desde Java 14+).

### Tema 3: Alcance y criterios de aceptación · Fundamentos · 30 min

#### Explicación

Muchos cursos fallan porque te piden tarjeta de crédito en la nube o asumen herramientas que nunca explican. Aquí todo corre **100 % en tu propio computador** usando **Docker** (cajas aisladas que traen cada programa ya configurado) y **Floci** (`127.0.0.1:4566`, un simulador gratuito de Amazon S3 y SQS).

Si nunca has visto una dirección como `127.0.0.1:4566` o `localhost:8081`, léela así: `127.0.0.1` y `localhost` significan siempre *"este mismo computador"*, y el número después de los dos puntos (`4566`, `8081`, `4200`) es la **puerta (puerto)** donde escucha cada programa para que no choquen entre sí.

También fijamos dos límites de producto claros: la aplicación móvil solicita permiso de cámara únicamente al tomar evidencia (sin seguimiento **GPS**) y el catálogo de conductores vive en un microservicio independiente por mTLS.

Al finalizar cada módulo verás el porcentaje acumulado del sistema, los archivos exactos que debes tener creados y cómo comprobar que compilan o responden antes de avanzar.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    M0[0-10%: Base + Estados] --> M1[10-25%: Dominio + DTOs]
    M1 --> M2[25-45%: APIs + Keycloak + mTLS]
    M2 --> M3[45-60%: Portal Angular]
    M3 --> M4[60-75%: App Flutter + AES-GCM]
    M4 --> M5[75-85%: S3 + Outbox + SQS]
    M5 --> M6[85-93%: Tests + CI]
    M6 --> M7[93-100%: Docker + Runbook]
```

**Paso 1 — Instalar las herramientas obligatorias por sistema operativo**

| Sistema | Pasos antes de empezar a programar |
|---|---|
| **Windows 10/11** | Instala Docker Desktop con WSL2, Temurin JDK 25, Node.js 22 LTS, Flutter 3.50+, AWS CLI v2 y Python 3. Instala Git for Windows y `jq`; agrega `flutter/bin` y `jq.exe` al `PATH`. |
| **macOS** | Instala Docker Desktop, JDK 25, Node.js 22, Flutter 3.50+, AWS CLI v2, `jq` y Python 3. `curl` y OpenSSL vienen con Command Line Tools; agrega `flutter/bin` al `PATH`. |
| **Linux** | Instala Docker Engine con el plugin Compose, JDK 25, Node.js 22, Flutter 3.50+, AWS CLI v2, `curl`, `jq`, OpenSSL y Python 3. Agrega `flutter/bin` al `PATH` y añade tu usuario al grupo `docker`. |

**Paso 2 — Verificar las versiones instaladas en una terminal nueva**

En Windows usa `py --version` en lugar de `python3 --version`:

```bash
docker compose version
java -version
node --version
flutter --version
aws --version
jq --version
openssl version
python3 --version
```

```salida
Docker Compose version v2.x
openjdk version "25..."
v22.x
Flutter 3.50+
aws-cli/2.x
jq-1.7+
OpenSSL 3.x
Python 3.x
```

**Evidencia real de entorno validado (referencia para comparar tu terminal):**

```salida
docker compose version -> Docker Compose version v5.8.1 (Docker Engine 29.10.1)
java --version         -> openjdk 25.0.5.1
node --version         -> v22.24.0 (npm 10.9.9)
flutter --version      -> Flutter 3.50.1 (Dart 3.14.0)
aws --version          -> aws-cli/2.43.7
```

Si `java -version` muestra otra versión (por ejemplo 17 o 21), Gradle rechazará el proyecto porque `build.gradle.kts` exige `JavaLanguageVersion.of(25)`.

**Para ir más allá:** [Docker Desktop](https://docs.docker.com/desktop/), [Temurin JDK 25](https://adoptium.net/temurin/releases/), [Node.js](https://nodejs.org/en/download), [Flutter](https://docs.flutter.dev/get-started/install), [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) y [jq](https://jqlang.org/download/).

#### Comprueba que funciona

1. **Hito 10 % completado:** confirmas los 8 comandos sin errores de versión (`java` en 25, `node` en 22+, `docker compose` v2) y tienes el esqueleto `farologistica-360/` creado.
2. Verifica que el demonio de Docker está encendido ejecutando `docker ps`.
3. **Siguiente paso (Módulo 1 · 10 % → 25 %):** construirás las entidades JPA (`Pedido`, `EventoPedido`), los repositorios, el manejador global de errores HTTP y los DTOs del contrato REST.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si detienes Docker Desktop y corres `docker ps`, ¿falla Java o falla el demonio de contenedores?
2. **Prueba:** ejecuta `docker info >/dev/null && echo "Docker activo"`; luego verifica qué pasa si cambias el puerto `:8081` en un solo archivo sin actualizar el resto (el portal no encontrará la API).

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fa0-acceso
pregunta: ¿Por qué se definen "límites de acceso" por tipo de usuario (operador, conductor) desde el inicio?
opciones:
- Por estética
- [x] Para que cada rol vea y haga solo lo que le corresponde (mínimo privilegio)
- Para ir más rápido
- Para usar menos base de datos
pista: Un conductor no debe ver el panel de operaciones completo.
paso: Dar a todos acceso total es un riesgo.
paso: Definir límites por rol aplica el mínimo privilegio desde el diseño.
```

```practica
id: fa0-ciclo
pregunta: Definir el "ciclo de vida de un pedido" (sus estados y transiciones) sirve para...
opciones:
- Decorar la documentación
- [x] Acordar un modelo común y validar qué transiciones son legales (no saltarse estados)
- Elegir el color de la app
- Nada
pista: Los estados ordenan toda la lógica.
paso: Sin estados claros, cada parte interpreta el pedido distinto.
paso: El ciclo de vida fija los estados y qué transiciones se permiten.
```
