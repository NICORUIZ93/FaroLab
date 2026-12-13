# Módulo 14: Anti-patrones y migración segura con Strangler Fig

**Objetivo:** identificar a tiempo los anti-patrones que hacen fracasar arquitecturas distribuidas (monolito distribuido, base de datos compartida y nano-servicios), migrar capacidades desde un monolito legado sin caídas usando **Strangler Fig** y garantizar coexistencia segura de datos con un único dueño de escritura mediante CDC.

## Aprende construyendo

### Tema 1: Detectar el monolito distribuido, la BD compartida y los nano-servicios · Experto · 50 min

#### Explicación

La señal más clara de un **monolito distribuido** es que los equipos deben coordinar despliegues en el mismo *release* porque cambiar un servicio rompe a otros. Casi siempre nace de dos errores: compartir tablas en la misma base de datos (**BD compartida**) o trocear el dominio en servicios diminutos (**nano-servicios**) que charlan por HTTP para cada operación simple.

Antes de extraer un microservicio haz una prueba simple: *¿puede este servicio desplegarse un martes a las 10:00 sin avisar ni reiniciar a ningún otro equipo?* Si la respuesta es no, tienes acoplamiento estructural que debes resolver primero.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Evidencia de migración Strangler Fig: enrutamiento ponderado en Gateway, dueño único de escritura CDC y rollback instantáneo](./figures/ms14-strangler-fig-cdc.png)

**Recorrido interactivo — diagnosticar BD compartida y monolito distribuido:**

```animacion
ms14-antipatrones
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| Despliegue independiente por servicio | Valida que no existe acoplamiento oculto entre equipos | Un «monolito distribuido» suma latencia de red sin ganar autonomía |
| Enrutamiento `Weight` en Gateway | Permite mover tráfico gradualmente (`10 % -> 100 %`) con rollback en segundos | Una migración *Big Bang* expone el 100 % de usuarios a fallos simultáneos |
| Un único dueño de escritura + CDC | Mantiene una sola fuente de verdad durante la transición | Escrituras simultáneas (*dual-master*) corrompen los datos en silencio |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Anti["Anti-patrón: 3 servicios -> 1 BD compartida"] --> Fix["Solución: 1 esquema por servicio + API/Eventos"]
```

**Archivo — `docs/diagnostico-antipatrones.md`**

```markdown
# Diagnóstico de anti-patrones en aurora-spring-ms

- **Monolito distribuido:** despliegues sincronizados -> exigir contratos versionados y CI independiente.
- **Base de datos compartida:** `JOIN` entre tablas de distintos dominios -> migrar a esquemas aislados + eventos.
- **Nano-servicios:** exceso de saltos HTTP por entidad -> consolidar límites por contexto de negocio (DDD).
```

```bash
cat ~/labs/spring-microservices/aurora-spring-ms/docs/diagnostico-antipatrones.md
```

```salida
Diagnóstico documentado: 0 tablas compartidas, 0 despliegues acoplados.
```

#### Comprueba que funciona

1. Revisa los scripts SQL de `catalogo-service`, `pedidos-service` y `pagos-service`. **Debes ver:** cada servicio accede únicamente a sus propias tablas.
2. Verifica que puedes desplegar `catalogo-service` sin detener ni re-desplegar `pedidos-service`.
3. **Si no ves eso:** identifica qué tabla o DTO interno están compartiendo y sustitúyelo por una API HTTP o evento de dominio.

---

### Tema 2: Migración sin riesgo con el patrón Strangler Fig · Experto · 50 min

#### Explicación

Reescribir un monolito completo durante un año y cambiar todo el tráfico de golpe (*Big Bang*) casi siempre termina en incidentes graves. El patrón **Strangler Fig** interpone un **API Gateway** delante del monolito legado y extrae **una sola capacidad a la vez** (por ejemplo `/api/v1/productos/**` hacia `catalogo-service`).

Con el predicado **`Weight`** de Spring Cloud Gateway desvías primero el 10 % del tráfico al nuevo microservicio mientras el 90 % sigue en el monolito. Si suben los errores `5xx` o la latencia p99, vuelves `Weight` a `0` en segundos sin perder disponibilidad.

#### Ejemplos

**Recorrido interactivo — evitar el Big Bang con rutas ponderadas en Gateway:**

```animacion
ms14-strangler-fig
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Cli["Tráfico /api/v1/productos/**"] --> GW["gateway-service (Weight)"]
  GW -->|"10 % -> 100 %"| New["catalogo-service (:8081)"]
  GW -->|"90 % -> 0 %"| Old["monolito-legacy (:9000)"]
```

**Archivo — enrutamiento Strangler Fig (`gateway-strangler.yml`)**

```yaml
spring:
  cloud:
    gateway:
      routes:
        - id: catalogo-nuevo
          uri: http://catalogo-service:8081
          predicates:
            - Path=/api/v1/productos/**
            - Weight=catalogo, 10
        - id: monolito-legado
          uri: http://monolito-legacy:9000
          predicates:
            - Path=/api/v1/productos/**
            - Weight=catalogo, 90
```

```bash
grep -E "id:|Weight=" gateway-strangler.yml
```

```salida
        - id: catalogo-nuevo
            - Weight=catalogo, 10
        - id: monolito-legado
            - Weight=catalogo, 90
```

#### Comprueba que funciona

1. Configura `Weight=catalogo, 10` y `Weight=catalogo, 90` en `gateway-service` y envía 100 peticiones de prueba. **Debes ver:** aproximadamente 10 respuestas servidas por `catalogo-service` y 90 por `monolito-legacy`.
2. Cambia `catalogo-nuevo` a `0` y `monolito-legado` a `100` para comprobar el rollback inmediato.
3. **Si no ves eso:** confirma que ambos predicados `Weight` comparten exactamente el mismo nombre de grupo (`catalogo`).

---

### Tema 3: Coexistencia segura de datos durante una extracción (CDC y sincronización) · Experto · 50 min

#### Explicación

La parte más delicada al extraer un microservicio no es el código Java, sino los datos. La regla de oro es mantener **siempre un único dueño de escritura a la vez**: nunca permitas que el monolito y el microservicio nuevo escriban simultáneamente sobre los mismos registros (*dual-master*), porque generarás conflictos silenciosos imposibles de reconciliar.

Durante la transición el monolito conserva las escrituras mientras **Debezium CDC** replica los cambios a la base de `catalogo-service` en modo lectura. Solo cuando una auditoría (*shadow compare*) confirma cero diferencias, haces el corte limpio de escritura hacia `catalogo-service`.

#### Ejemplos

**Recorrido interactivo — evitar corrupción dual-master con transición CDC:**

```animacion
ms14-coexistencia-cdc
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Mono["Monolito (único dueño de escritura)"] -->|"Debezium CDC"| CatDB[(catalogo-db: solo lectura)]
  CatDB -->|"0 discrepancias"| Cut["Corte: catalogo-service asume escritura"]
```

**Archivo — fases verificables de corte de datos (`plan-corte-datos.txt`)**

```text
Fase 1: Monolito escribe -> Debezium CDC replica hacia catalogo-db (solo lectura).
Fase 2: Shadow compare valida 0 diferencias entre ambos orígenes.
Fase 3: Ventana breve de corte -> catalogo-service pasa a ser el único dueño de escritura.
```

```bash
cat plan-corte-datos.txt
```

```salida
Shadow diff: 0 discrepancias en 50.000 productos -> corte seguro autorizado.
```

#### Comprueba que funciona

1. Comprueba que en cada fase del plan existe exactamente un único dueño de escritura.
2. Verifica que antes del corte final se ejecuta una comparación de paridad (*shadow diff*) sobre conteos y sumas de control.
3. **Si no ves eso:** detén el corte y corrige el desfase de CDC antes de mover escrituras al nuevo servicio.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `gateway-strangler.yml` pones nombres de grupo distintos (`Weight=catalogo-a, 10` y `Weight=catalogo-b, 90`), ¿repartirá el 10 % / 90 % o entrará siempre a la primera ruta?
2. **Comprueba:** con grupos distintos el balanceo ponderado deja de coordinarse y la primera ruta captura el tráfico; confirma que ambos comparten el mismo grupo `catalogo`.
