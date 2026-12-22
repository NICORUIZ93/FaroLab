# Módulo 17: Anti-patrones y migración incremental con Strangler Fig

**Objetivo:** evitar los errores arquitectónicos que convierten a `reparto-ms` en un monolito distribuido (BD compartida, nano-servicios, despliegues acoplados), extraer capacidades desde un monolito legado sin caídas usando **Strangler Fig** con **Spring Cloud Gateway (`2026.0.0`)** sobre **Spring Boot 4.2** y **Java 25**, probar en vivo el desvío ponderado (`10/90`) y el rollback (`0/100`) con `curl`, y asegurar un único dueño de escritura durante la transición.

**Vienes de:** [Módulo 16: FinOps en microservicios: Right-Sizing y Tail Sampling](/curso/spring-microservices/16).

**Sigues con:** [Módulo 18: Integración de pasarela de pago en `pagos-service`](/curso/spring-microservices/18).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

Separar un sistema en varios repositorios no crea microservicios automáticamente. Si los servicios comparten tablas SQL o exigen coordinar despliegues el mismo viernes por la noche, construiste un **monolito distribuido**: tiene toda la latencia de red de los microservicios y ninguna de sus ventajas.

Además, pocas empresas nacen de cero: casi siempre existe un monolito en producción que factura dinero hoy y debes extraerlo módulo a módulo (**Strangler Fig**) sin apagar el negocio durante meses.

#### Ejemplos

**Recorrido interactivo — diagnosticar BD compartida y monolito distribuido:**

```animacion
ms14-antipatrones
```

**Entiende qué distingue una arquitectura sana de una trampa:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Despliegue independiente por servicio | Valida que cada servicio evoluciona por contrato | Un cambio interno en `conductores` tumba `pedidos` |
| Enrutamiento `Weight` en Gateway | Desvía `10 % -> 100 %` con rollback en segundos | Un corte total *Big Bang* expone el 100 % del tráfico a fallos |
| Único dueño de escritura + CDC | Mantiene una sola fuente de verdad en transición | Escrituras paralelas (*dual-master*) corrompen datos en silencio |

```bash
./gradlew bootJar --no-daemon -q
```

```salida
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Haz la prueba del martes a las 10:00 en `reparto-ms`: ¿puedes desplegar `conductores-service` hoy sin coordinar ni reiniciar `pedidos-service`?
2. Revisa si `gateway-service` ya usa `spring-cloud-starter-gateway-server-webflux` (`2026.0.0`) sobre Netty.
3. **Si no ves eso:** revisa la versión del BOM `spring-cloud-dependencies` en `build.gradle.kts`.

---

### Tema 2: Detectar monolito distribuido, BD compartida y nano-servicios · Experto · 20 min

#### Explicación

Tres anti-patrones explican la mayoría de proyectos fallidos de microservicios. El primero es la **base de datos compartida**: dos servicios hacen `JOIN` sobre las mismas tablas, rompiendo el aislamiento. El segundo son los **nano-servicios**: partir una entidad en servicios diminutos que generan diez saltos HTTP para crear un pedido.

El tercero es el **monolito distribuido**: acoplar despliegues por DTOs internos o eventos no versionados. Registra tu diagnóstico en `docs/diagnostico-antipatrones.md` y corrige los límites antes de crear más servicios.

#### Ejemplos

**Recorrido interactivo — del `JOIN` cruzado a límites limpios por contexto:**

```animacion
ms14-antipatrones
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Anti["Anti-patrón: 3 servicios -> 1 BD compartida"] --> Fix["Solución: 1 esquema por servicio + API/Eventos"]
```

**Archivo — `docs/diagnostico-antipatrones.md`**

```markdown
# Diagnóstico de anti-patrones en reparto-ms

- **Monolito distribuido:** despliegues sincronizados -> exigir contratos versionados y CI independiente.
- **Base de datos compartida:** `JOIN` entre tablas de distintos dominios -> migrar a esquemas aislados + eventos Outbox.
- **Nano-servicios:** exceso de saltos HTTP por entidad -> consolidar límites por Bounded Context (pedidos, conductores, pagos).
```

```bash
cat docs/diagnostico-antipatrones.md
```

```salida
- Monolito distribuido -> contratos versionados y CI independiente por servicio.
- Base de datos compartida -> Database per Service + eventos Outbox.
- Nano-servicios -> agrupar por Bounded Context real (pedidos, conductores, pagos).
```

#### Comprueba que funciona

1. Revisa los scripts Flyway de `pedidos-service`, `conductores-service` y `pagos-service`. **Debes ver:** cero consultas SQL hacia tablas de otro dominio.
2. Verifica que los pipelines de CI de cada servicio corren y despliegan por separado.
3. **Si no ves eso:** sustituye la lectura directa de tabla ajena por una proyección local alimentada vía eventos.

---

### Tema 3: Patrón Strangler Fig con Spring Cloud Gateway (`Weight`) · Experto · 25 min

#### Explicación

Reescribir un monolito durante diez meses y cambiar todo el DNS en una sola noche (*Big Bang*) casi siempre acaba en incidentes graves. Con el patrón **Strangler Fig**, pones a **`gateway-service`** frente al monolito y migras **una sola ruta** cada vez (por ejemplo `/conductores`).

En Spring Boot 4.2 + Spring Cloud `2026.0.0` (`spring.cloud.gateway.server.webflux.routes`), el predicado **`Weight=conductores, 10`** envía el 10 % del tráfico a `conductores-service` mientras `Weight=conductores, 90` mantiene el 90 % en el monolito legado.

#### Ejemplos

**Recorrido interactivo — evitar el Big Bang con rutas ponderadas en Gateway:**

```animacion
ms14-strangler-fig
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Cli["Tráfico /conductores"] --> GW["gateway-service (Weight=conductores)"]
  GW -->|"10 % -> 100 %"| New["conductores-service (:8081)"]
  GW -->|"90 % -> 0 %"| Old["monolito-legado (:9000)"]
```

**Archivo — `gateway-service/src/main/resources/application.yml` (`Weight=conductores`)**

```yaml
spring:
  cloud:
    gateway:
      server:
        webflux:
          routes:
            - id: conductores-nuevo
              uri: http://127.0.0.1:8081
              predicates:
                - Path=/conductores
                - Weight=conductores, 10
            - id: monolito-legado
              uri: http://127.0.0.1:9000
              predicates:
                - Path=/conductores
                - Weight=conductores, 90
```

```bash
grep -E "id:|Weight=" application.yml
```

```salida
            - id: conductores-nuevo
                - Weight=conductores, 10
            - id: monolito-legado
                - Weight=conductores, 90
```

#### Comprueba que funciona

1. Confirma que tu dependencia usa `spring-cloud-dependencies:2026.0.0` con `spring-cloud-starter-gateway-server-webflux`.
2. Verifica el prefijo exacto de Spring Cloud `2026.0.0`: `spring.cloud.gateway.server.webflux.routes`.
3. **Si no ves eso:** revisa el módulo 5 del curso donde configuramos `gateway-service` desde cero.

---

### Tema 4: Prueba en caliente: reparto 10/90 y rollback 0/100 en vivo con `curl` · Experto · 25 min

#### Explicación

Midamos el enrutamiento ponderado **en caliente** arrancando el JAR real de Gateway y enviando 100 peticiones seguidas con `curl`. Bajo la configuración inicial (`10 / 90`), exactamente 10 peticiones aterrizan en `conductores-service` y 90 en el monolito legado.

Si detectas latencia p99 alta o errores `5xx` en el servicio nuevo, activas un archivo `application-rollback.yml` con perfil `rollback` (`0 / 100`) **sin recompilar el código**: al instante, las 100 peticiones regresan al monolito legado.

#### Ejemplos

**Recorrido interactivo — tráfico canario real y rollback instantáneo:**

```animacion
ms14-strangler-fig
```

**Archivo — `application-rollback.yml` (junto al JAR, sin recompilar)**

```yaml
spring:
  cloud:
    gateway:
      server:
        webflux:
          routes:
            - id: conductores-nuevo
              uri: http://127.0.0.1:8081
              predicates:
                - Path=/conductores
                - Weight=conductores, 0
            - id: monolito-legado
              uri: http://127.0.0.1:9000
              predicates:
                - Path=/conductores
                - Weight=conductores, 100
```

```bash
# Terminal 1: arranca el Gateway con pesos 10 / 90
java -jar build/libs/reparto-gateway-strangler-0.0.1-SNAPSHOT.jar

# Terminal 2: envía 100 peticiones y cuenta quién responde
for i in $(seq 1 100); do curl -s http://127.0.0.1:18096/conductores; done

# Terminal 1 (Rollback sin recompilar): reinicia con --spring.profiles.active=rollback
java -jar build/libs/reparto-gateway-strangler-0.0.1-SNAPSHOT.jar --spring.profiles.active=rollback
```

```salida
=== Weight 10 / 90 ===
conductores-service=10 | monolito-legado=90 (de 100 peticiones)

=== Rollback instantáneo (perfil rollback: Weight 0 / 100) ===
conductores-service=0 | monolito-legado=100 (de 100 peticiones)
```

#### Comprueba que funciona

1. Arranca el Gateway en caliente y dispara 100 peticiones con `curl`. **Debes ver:** reparto proporcional (`10 / 90`) entre ambos orígenes.
2. Activa `--spring.profiles.active=rollback` leyendo `application-rollback.yml` sin tocar código Java ni recompilar el JAR. **Debes ver:** `conductores-service=0 | monolito-legado=100`.
3. **Si no ves eso:** evita sobrescribir elementos parciales como `routes[0].predicates[1]` desde argumentos de consola; usa el perfil YAML completo para reemplazar la lista de rutas limpiamente.

---

### Tema 5: Coexistencia segura de datos con un único dueño de escritura y CDC · Experto · 20 min

#### Explicación

En una extracción con Strangler Fig, lo más delicado nunca es el código Java, sino los datos compartidos durante la migración. La regla innegociable es mantener **un único dueño de escritura a la vez**: jamás permitas escrituras simultáneas en el monolito y en `conductores-service` (*dual-master*), o sufrirás conflictos imposibles de conciliar (*split-brain*).

La transición segura ocurre en tres fases: 1) el monolito sigue siendo el único escritor y **Debezium CDC** replica cambios hacia `conductores-db` en modo lectura; 2) ejecutas una auditoría comparativa (*shadow diff*) hasta confirmar 0 discrepancias; 3) ejecutas el corte limpio donde `conductores-service` pasa a ser el único dueño de escritura.

#### Ejemplos

**Recorrido interactivo — evitar corrupción *dual-master* durante la transición:**

```animacion
ms14-coexistencia-cdc
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Mono["Monolito (único dueño de escritura)"] -->|"Debezium CDC"| CondDB[("conductores-db: solo lectura")]
  CondDB -->|"Shadow diff = 0"| Cut["Corte: conductores-service asume escritura"]
```

**Archivo — plan verificable de corte (`plan-corte-datos.txt`)**

```text
Fase 1: Monolito escribe -> Debezium CDC replica a conductores-db (solo lectura).
Fase 2: Shadow compare verifica 0 discrepancias sobre conteos y sumas de control.
Fase 3: Corte limpio -> conductores-service asume escritura exclusiva.
```

```bash
cat plan-corte-datos.txt
```

```salida
Fase 1: Monolito escribe -> Debezium CDC replica a conductores-db (solo lectura).
Fase 2: Shadow compare verifica 0 discrepancias sobre conteos y sumas de control.
Fase 3: Corte limpio -> conductores-service asume escritura exclusiva.
```

#### Comprueba que funciona

1. Verifica en tu plan de migración que en cada instante de tiempo existe exactamente un único dueño de escritura.
2. Ejecuta tu comparación de paridad (*shadow diff*) antes de habilitar tráfico de escritura (`POST`/`PUT`) hacia el nuevo microservicio.
3. **Si no ves eso:** detén el corte y revisa el lag del conector CDC antes de cambiar pesos de escritura.

---

### Tema 6: El error más común: dual-master o grupos `Weight` con nombres distintos · Experto · 15 min

#### Explicación

Al configurar rutas Strangler Fig en YAML ocurre un error sutil: poner nombres de grupo distintos en el predicado `Weight` (`Weight=conductores-a, 10` en la primera ruta y `Weight=conductores-b, 90` en la segunda). Al no pertenecer al mismo grupo, Gateway no balancea `10 / 90` y la primera ruta captura el tráfico según el orden de coincidencia.

Otro error crítico al hacer rollback desde CLI es intentar mutar solo `routes[0].predicates[1]` en línea de comandos: Spring Boot rechaza el binding parcial de listas en `GatewayProperties` (`Could not bind properties to 'GatewayProperties'`). La vía limpia es activar el perfil `--spring.profiles.active=rollback` con ambas rutas completas.

#### Ejemplos

**Recorrido interactivo — evitar *split-brain* de datos y errores de grupo `Weight`:**

```animacion
ms14-coexistencia-cdc
```

```bash
grep -E "Weight=" application.yml application-rollback.yml
```

```salida
application.yml:                - Weight=conductores, 10
application.yml:                - Weight=conductores, 90
application-rollback.yml:                - Weight=conductores, 0
application-rollback.yml:                - Weight=conductores, 100
```

#### Comprueba que funciona

1. Revisa que todas las rutas que reparten tráfico entre monolito y microservicio comparten exactamente el mismo nombre de grupo (`conductores`).
2. Comprueba tu rollback en vivo usando el perfil `rollback` en YAML antes de llevar cambios a producción.
3. **Si no ves eso:** revisa los logs de arranque de Netty para confirmar que `GatewayProperties` enlazó sin errores.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `application.yml` cambias la primera ruta a `Weight=conductores-nuevo, 10` dejando la segunda como `Weight=conductores, 90`, ¿seguirán sumando `10 / 90` en un solo grupo de pesos?
2. **Comprueba:** al tener nombres de grupo diferentes, ambos predicados calculan pesos independientes (100 % dentro de su propio grupo de un elemento) y rompe el reparto `10/90`; vuelve a unificar el nombre de grupo `conductores`.

**Para ir más allá:** consulta el artículo de Martin Fowler sobre [Strangler Fig Application](https://martinfowler.com/bliki/StranglerFigApplication.html) y la referencia de [Weight Route Predicate Factory](https://docs.spring.io/spring-cloud-gateway/reference/spring-cloud-gateway/request-predicates-factories.html#the-weight-route-predicate-factory).


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms17-strangler
pregunta: El patrón Strangler Fig migra un monolito a microservicios...
opciones:
- Reescribiendo todo de una vez
- [x] Reemplazando funcionalidad poco a poco, mientras el monolito sigue vivo, hasta "estrangularlo"
- Apagando el monolito el primer día
- Sin tocar el monolito nunca
pista: Como la higuera que envuelve al árbol hasta reemplazarlo.
paso: Reescribir todo de golpe es arriesgadísimo.
paso: Strangler desvía funciones una a una a servicios nuevos, hasta retirar el monolito.
```

```practica
id: ms17-incremental
pregunta: La ventaja principal de una migración incremental es...
opciones:
- Que es más barata siempre
- [x] Reducir el riesgo: cada paso es pequeño, reversible y verificable en producción
- Que no necesita pruebas
- Que evita el API Gateway
pista: Pasos chicos, riesgo chico.
paso: Un cambio enorme de una vez es difícil de revertir si falla.
paso: Incremental permite avanzar, verificar y volver atrás por partes.
```
