# Módulo 9: API Gateway, patrón BFF y rate limiting de borde

**Objetivo:** centralizar la entrada de `aurora-spring-ms` en `gateway-service` (`:8080`) con Spring Cloud Gateway, proteger los microservicios internos con Rate Limiting distribuido en Redis (`429 Too Many Requests`) y diseñar un BFF ligero para clientes móviles sin contaminar los servicios de dominio.

## Aprende construyendo

### Tema 1: Construir gateway-service (:8080) con Spring Cloud Gateway · Integración · 50 min

#### Explicación

Si la web y la app móvil llaman directamente a los puertos internos (`:8081`, `:8082`, `:8083`), cualquier cambio de topología obliga a actualizar todos los clientes. Un **API Gateway** ofrece una única puerta de entrada (`:8080`) que enruta por predicados (`Path`, `Method`) y centraliza tareas de borde: TLS, CORS, rate limiting y trazabilidad inicial.

Mantén siempre el **Gateway delgado**: enrutamiento y políticas transversales sí; reglas de negocio de pedidos o consultas directas a bases de datos de dominio **nunca**.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Evidencia del API Gateway (:8080): enrutamiento limpio, 429 con Redis Token Bucket y respuesta ligera de BFF](./figures/ms09-gateway-ratelimit-bff.png)

**Recorrido interactivo — de clientes acoplados a puertos internos al Gateway delgado:**

```animacion
ms09-gateway
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| Rutas declarativas `Path=/api/v1/**` | Desacopla la URL pública de los puertos y hosts internos | Mover un servicio rompe las apps móviles ya instaladas |
| `RequestRateLimiter` con Redis | Corta ráfagas abusivas (`429`) antes de saturar PostgreSQL | Un bot agota el pool de conexiones y tumba el checkout |
| Capa BFF dedicada por cliente | Adapta payloads a móvil/web sin ensuciar el dominio | Cada ajuste visual en móvil obliga a desplegar `catalogo-service` |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Cli["Web / App Móvil (:8080)"] --> GW["gateway-service (Spring Cloud Gateway)"]
  GW -->|"/api/v1/productos/**"| Cat["catalogo-service :8081"]
  GW -->|"/api/v1/pedidos/**"| Ped["pedidos-service :8082"]
```

**Archivo — `gateway-service/src/main/resources/application.yml`**

```yaml
server:
  port: 8080

spring:
  application:
    name: gateway-service
  cloud:
    gateway:
      routes:
        - id: catalogo-route
          uri: ${CATALOGO_URI:http://localhost:8081}
          predicates:
            - Path=/api/v1/productos/**
        - id: pedidos-route
          uri: ${PEDIDOS_URI:http://localhost:8082}
          predicates:
            - Path=/api/v1/pedidos/**
```

```bash
curl -s http://localhost:8080/api/v1/productos/CAF-001
```

```salida
{"sku":"CAF-001","nombre":"Café Aurora 500g","precioCentavos":1490,"activo":true}
```

#### Comprueba que funciona

1. Arranca `catalogo-service` (`:8081`) y `gateway-service` (`:8080`), y ejecuta `curl -s http://localhost:8080/api/v1/productos/CAF-001`. **Debes ver:** el JSON del producto devuelto a través de `:8080`.
2. Confirma que `gateway-service` no tiene dependencia de JPA ni acceso directo a PostgreSQL.
3. **Si no ves eso:** revisa que no mezclaste `spring-boot-starter-web` con el Gateway reactivo (WebFlux); si prefieres MVC usa `spring-cloud-starter-gateway-mvc`.

---

### Tema 2: Rate Limiting distribuido con Token Bucket en Redis (429 Too Many Requests) · Integración · 45 min

#### Explicación

Sin límite de tráfico en el borde, un bot que lanza miles de consultas por segundo sobre `/api/v1/productos` agota el pool de conexiones de PostgreSQL y deja sin servicio a clientes legítimos. El filtro **`RequestRateLimiter`** de Spring Cloud Gateway aplica el algoritmo **Token Bucket** respaldado por **Redis** para compartir el contador entre todas las réplicas del Gateway.

Cada cliente recibe un balde con `burstCapacity` fichas que se recarga a ritmo `replenishRate` por segundo. Cuando el balde se vacía, el Gateway responde **`429 Too Many Requests`** inmediatamente sin molestar a los microservicios internos.

#### Ejemplos

**Recorrido interactivo — de pool agotado por ráfagas a protección 429 con Redis:**

```animacion
ms09-rate-limit
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Bot["Cliente / Bot"] --> RL{"Token Bucket Redis (10/s, burst 20)"}
  RL -->|"Tiene ficha"| Svc["catalogo-service (200 OK)"]
  RL -->|"Sin fichas"| R429["429 Too Many Requests"]
```

**Archivo — filtro Redis y `KeyResolver` en `gateway-service`**

```yaml
spring:
  cloud:
    gateway:
      routes:
        - id: catalogo-route
          uri: ${CATALOGO_URI:http://localhost:8081}
          predicates:
            - Path=/api/v1/productos/**
          filters:
            - name: RequestRateLimiter
              args:
                redis-rate-limiter.replenishRate: 10
                redis-rate-limiter.burstCapacity: 20
                key-resolver: "#{@clienteKeyResolver}"
```

```java
@Bean
KeyResolver clienteKeyResolver() {
    return exchange -> Mono.justOrEmpty(
        exchange.getRequest().getHeaders().getFirst("X-Client-Id")
    ).defaultIfEmpty(
        exchange.getRequest().getRemoteAddress().getAddress().getHostAddress()
    );
}
```

```bash
for i in $(seq 1 25); do
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/api/v1/productos/CAF-001
done | sort | uniq -c
```

```salida
  20 200
   5 429
```

#### Comprueba que funciona

1. Lanza 25 peticiones consecutivas contra `http://localhost:8080/api/v1/productos/CAF-001` con Redis encendido. **Debes ver:** 20 respuestas `200` y 5 respuestas `429 Too Many Requests`.
2. Revisa los logs de `catalogo-service` y confirma que solo recibió las 20 peticiones permitidas.
3. **Si no ves eso:** verifica que Redis corre en `localhost:6379` y que el bean `clienteKeyResolver` coincide exactamente con `#{@clienteKeyResolver}`.

---

### Tema 3: Patrón BFF (Backend for Frontend) para web y móvil sin inflar servicios internos · Integración · 45 min

#### Explicación

Una pantalla de escritorio necesita tablas completas y filtros avanzados, mientras una app móvil con señal débil necesita un payload compacto con tres campos. Si metes campos específicos de cada interfaz dentro de `catalogo-service`, acoplas el dominio central a cada cambio visual.

El patrón **BFF** (*Backend for Frontend*) crea una capa delgada por tipo de experiencia (web o móvil) que **agrega, recorta y adapta** respuestas de los microservicios internos sin duplicar reglas de negocio ni acceder directamente a sus bases de datos.

#### Ejemplos

**Recorrido interactivo — aislar necesidades visuales en un BFF sin tocar el dominio:**

```animacion
ms09-bff
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Mob["App Móvil"] --> BFF["mobile-bff (payload compacto)"]
  BFF --> Cat["catalogo-service"]
  BFF --> Ped["pedidos-service"]
```

**Archivo — `MobileBffController.java`**

```java
package com.aurora.gateway;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

@RestController
public class MobileBffController {

    private final RestClient catalogo;

    public MobileBffController(RestClient catalogo) {
        this.catalogo = catalogo;
    }

    public record ProductoInterno(String sku, String nombre, int precioCentavos, boolean activo) {}
    public record ResumenMovil(String sku, String nombre, int precioCentavos) {}

    @GetMapping("/bff/mobile/resumen/{sku}")
    public ResumenMovil resumen(@PathVariable String sku) {
        ProductoInterno p = catalogo.get()
            .uri("/api/v1/productos/{sku}", sku)
            .retrieve()
            .body(ProductoInterno.class);
        return new ResumenMovil(p.sku(), p.nombre(), p.precioCentavos());
    }
}
```

```bash
curl -s http://localhost:8080/bff/mobile/resumen/CAF-001
```

```salida
{"sku":"CAF-001","nombre":"Café Aurora 500g","precioCentavos":1490}
```

#### Comprueba que funciona

1. Compara la respuesta de `/api/v1/productos/CAF-001` con `/bff/mobile/resumen/CAF-001`. **Debes ver:** el BFF devuelve solo los 3 campos necesarios para la tarjeta móvil sin alterar `catalogo-service`.
2. Verifica que `MobileBffController` no calcula precios, descuentos ni stock: delega toda regla de negocio a los microservicios dueños.
3. **Si no ves eso:** revisa que la URI base de `catalogo` apunte a `http://localhost:8081`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si reduces `burstCapacity` de `20` a `2` en `gateway-service/src/main/resources/application.yml` y lanzas 5 peticiones seguidas con `curl`, ¿cuántas responderán `200` y cuántas `429`?
2. **Comprueba:** reinicia `gateway-service`, ejecuta el bucle de 5 `curl`, confirma `2` respuestas `200` y `3` respuestas `429`, y vuelve a dejar `burstCapacity: 20`.
