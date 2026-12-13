# Módulo 13: Gobernanza técnica: ADRs, C4, Spring Modulith y FinOps

**Objetivo:** mantener coherente la arquitectura de `aurora-spring-ms` a largo plazo usando ADRs inmutables y diagramas C4 versionados en Git, Fitness Functions automatizadas con ArchUnit en CI y prácticas FinOps (Right-Sizing y Tail Sampling) para controlar el costo de cómputo y observabilidad.

## Aprende construyendo

### Tema 1: Documentación viva: ADRs inmutables y diagramas C4 en Git · Experto · 50 min

#### Explicación

En arquitecturas con varios equipos, los diagramas en herramientas externas se desactualizan en semanas y las decisiones arquitectónicas se pierden cuando cambia el personal. Un **ADR** (*Architecture Decision Record*) es un documento corto en Markdown guardado junto al código (`docs/adr/`) que registra **contexto, decisión y consecuencias**.

Regla fundamental: un ADR aceptado **nunca se sobrescribe**. Si la arquitectura cambia meses después, creas un nuevo ADR (`0002-...`) y marcas el anterior como `Superseded by 0002`, conservando el historial real del porqué. Junto con diagramas **C4** en texto (Mermaid/Structurizr) dentro de Git, la documentación evoluciona en los mismos Pull Requests que el código.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Evidencia de gobernanza técnica: ADR inmutable en Git, pruebas ArchUnit en verde y Tail Sampling FinOps](./figures/ms13-gobernanza-archunit-finops.png)

**Recorrido interactivo — por qué nunca sobrescribir ADRs aceptados:**

```animacion
ms13-adr-c4
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| ADRs inmutables en `docs/adr/` | Conserva el contexto histórico de cada decisión técnica | El equipo repite debates resueltos o revierte decisiones críticas sin saber por qué |
| Fitness Functions con ArchUnit en CI | Verifica reglas de capas automáticamente en cada Pull Request | El código degrada hacia un «espagueti» porque nadie recuerda reglas en wikis |
| Tail Sampling + Right-Sizing | Guarda 100 % de errores/lentos y ajusta CPU/RAM al p95 real | El costo de trazas (*Observability Tax*) y pods ociosos dispara la factura |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  PR["Pull Request en Git"] --> ADR["docs/adr/0001-*.md (inmutable)"]
  PR --> C4["Diagrama C4 en texto (Mermaid)"]
  PR --> CI["CI: ArchUnit + Tests"]
```

**Archivo — `docs/adr/0001-database-per-service.md`**

```markdown
# ADR-0001: Database per Service en aurora-spring-ms

- **Estado:** Aceptado
- **Contexto:** `catalogo-service`, `pedidos-service` y `pagos-service` necesitan desplegar y escalar sin bloqueos mutuos.
- **Decisión:** cada microservicio es dueño exclusivo de su esquema PostgreSQL; se prohíben `JOIN` SQL cruzados.
- **Consecuencias:** autonomía de despliegue; la consistencia entre servicios se resuelve mediante Transactional Outbox y Sagas.
```

```bash
ls -1 ~/labs/spring-microservices/aurora-spring-ms/docs/adr/
```

```salida
0001-database-per-service.md
```

#### Comprueba que funciona

1. Crea `docs/adr/0001-database-per-service.md` dentro de tu repositorio y haz commit junto al diagrama C4. **Debes ver:** la decisión y su contexto versionados en Git.
2. Verifica que ante un cambio futuro de base de datos crearías `0002-...` sin borrar `0001`.
3. **Si no ves eso:** revisa que la carpeta `docs/adr/` no esté ignorada en `.gitignore`.

---

### Tema 2: Fitness Functions automatizadas en CI con ArchUnit · Experto · 50 min

#### Explicación

Una **Fitness Function** es una prueba automatizada que protege una propiedad arquitectónica en cada ejecución de CI. Con **ArchUnit** (y `ApplicationModules.verify()` en Spring Modulith), puedes exigir en Java que el paquete `..domain..` nunca importe `org.springframework.web..` y que ningún controlador acceda directamente a repositorios JPA saltándose la capa de servicio.

Si un desarrollador introduce una dependencia prohibida, `./gradlew test` falla en segundos con el nombre exacto de la clase infractora antes de llegar a producción.

#### Ejemplos

**Recorrido interactivo — del acoplamiento silencioso a reglas verificadas con ArchUnit:**

```animacion
ms13-archunit
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Web["..web.. (Controllers)"] --> App["..application.. (Services)"]
  App --> Dom["..domain.. (Reglas puras)"]
  Arch["ArchUnit en CI"] -.->|"Bloquea si domain importa web"| Dom
```

**Archivo — `pedidos-service/src/test/java/com/aurora/pedidos/ArchitectureFitnessTest.java`**

```java
package com.aurora.pedidos;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

@AnalyzeClasses(packages = "com.aurora.pedidos")
class ArchitectureFitnessTest {

    @ArchTest
    static final ArchRule dominioSinDependenciasWeb =
        noClasses().that().resideInAPackage("..domain..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("..web..", "org.springframework.web..");
}
```

```bash
./gradlew :pedidos-service:test --tests "*ArchitectureFitnessTest*"
```

```salida
ArchitectureFitnessTest > dominioSinDependenciasWeb PASSED
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `./gradlew :pedidos-service:test --tests "*ArchitectureFitnessTest*"`. **Debes ver:** la regla `dominioSinDependenciasWeb` en verde (`PASSED`).
2. Confirma que la prueba corre dentro del job estándar de CI sin requerir Docker.
3. **Si no ves eso:** revisa que el paquete declarado en `@AnalyzeClasses` coincida con tu paquete raíz real.

---

### Tema 3: FinOps para microservicios: Right-Sizing y Observability Tax · Experto · 50 min

#### Explicación

Dividir un sistema en microservicios multiplica el gasto en infraestructura si no aplicas **FinOps**. Los dos fugas más comunes son el sobre-aprovisionamiento de pods (pedir `4 vCPU` cuando el percentil p95 real usa `250m`) y el **Observability Tax**: guardar el 100 % de trazas de tráfico sano (`sampling.probability: 1.0`) a miles de peticiones por segundo.

La estrategia profesional es **Tail Sampling** en el OpenTelemetry Collector: retiene el **100 %** de peticiones con error (`5xx`) o latencia superior a `500 ms`, y solo un `5 %` del tráfico rápido y sano, recortando hasta un 85 % el costo de almacenamiento sin perder visibilidad ante incidentes.

#### Ejemplos

**Recorrido interactivo — reducir 85 % el costo de trazas sin perder un solo error:**

```animacion
ms13-finops
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Traf["100 % trazas en OTel Collector"] --> Tail{"Tail Sampling"}
  Tail -->|"Errores 5xx o > 500ms"| Keep["Guardar 100 %"]
  Tail -->|"Tráfico sano rápido"| Sample["Guardar 5 % (-85 % costo)"]
```

**Archivo — política de Tail Sampling (`otel-tail-sampling.yaml`)**

```yaml
processors:
  tail_sampling:
    decision_wait: 10s
    policies:
      - name: errores-siempre
        type: status_code
        status_code:
          status_codes: [ERROR]
      - name: lentos-siempre
        type: latency
        latency:
          threshold_ms: 500
      - name: trafico-sano-5pct
        type: probabilistic
        probabilistic:
          sampling_percentage: 5
```

```bash
grep -E "status_codes|threshold_ms|sampling_percentage" otel-tail-sampling.yaml
```

```salida
          status_codes: [ERROR]
          threshold_ms: 500
          sampling_percentage: 5
```

#### Comprueba que funciona

1. Verifica que tu política de muestreo en producción conserva el 100 % de errores y latencias > 500 ms mientras muestrea el tráfico sano.
2. Compara tus `requests` de CPU/RAM con el uso p95 real en Prometheus para aplicar *Right-Sizing*.
3. **Si no ves eso:** revisa que el OpenTelemetry Collector recibe todos los spans de una misma traza en la misma instancia para poder aplicar *Tail Sampling*.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si agregas temporalmente un `import org.springframework.web.bind.annotation.RestController;` dentro de una clase en `..domain..` y corres `./gradlew :pedidos-service:test`, ¿compilará Java o fallará la prueba de ArchUnit?
2. **Comprueba:** Java compila sin quejarse, pero `ArchitectureFitnessTest` falla en rojo señalando exactamente la clase infractora; elimina el import para volver a verde.
