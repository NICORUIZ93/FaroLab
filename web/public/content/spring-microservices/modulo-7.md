# Módulo 7: Seguridad en microservicios: JWT, JWKS, BOLA y mTLS

**Objetivo:** aplicar seguridad Zero-Trust en `aurora-spring-ms` validando JWT con JWKS en cada servicio, impidiendo fugas de datos entre clientes (BOLA), propagando identidad con Token Relay y cifrando tráfico interno con mTLS recargable.

## Aprende construyendo

### Tema 1: Zero-Trust: cada microservicio valida su propio JWT con JWKS · Integración · 50 min

#### Explicación

Confiar únicamente en el API Gateway («perímetro duro, interior blando») deja expuesta toda la red privada ante un fallo SSRF o un contenedor comprometido. **Zero-Trust** significa que cada microservicio (`catalogo-service`, `pedidos-service`, `pagos-service`) actúa como su propio **OAuth2 Resource Server** y verifica la firma del JWT.

La validación asimétrica (RS256/ES256) ocurre localmente en microsegundos usando la clave pública cacheada desde `jwk-set-uri` (**JWKS**), sin hacer llamadas extra al servidor de identidad por cada petición. Además aplicamos **deny-by-default**: toda ruta exige autenticación salvo `/actuator/health/**` para probes de salud.

Nunca aceptes cabeceras planas sin firma como `X-User-Id: admin` suponiendo que solo el Gateway las envía.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Evidencia de seguridad Zero-Trust en aurora-spring-ms: 401 sin JWT, 404 por control BOLA y mTLS activo](./figures/ms07-zero-trust-mtls.png)

**Recorrido interactivo — del error típico con cabeceras planas a Resource Server con JWKS:**

```animacion
ms07-zero-trust
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `oauth2ResourceServer(jwt)` por servicio | Verifica la firma criptográfica localmente con JWKS | Un atacante en red interna falsifica cabeceras como `X-User-Id` |
| `hasAuthority("SCOPE_pedidos:write")` | Exige permisos granulares por ruta y verbo HTTP | Un token de solo lectura podría crear o modificar pedidos |
| `SessionCreationPolicy.STATELESS` | Evita sesiones en memoria que rompen el escalado horizontal | El servicio consume RAM por usuario y falla detrás de un balanceador |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  GW["gateway-service (:8080)"] -->|"Reenvía Bearer JWT"| Ped["pedidos-service (:8082) valida JWKS + scopes"]
  Ped -->|"Propaga token / mTLS"| Cat["catalogo-service (:8081) valida JWKS"]
```

**Archivo — `pedidos-service/src/main/java/com/aurora/pedidos/PedidosSecurityConfig.java`**

```java
package com.aurora.pedidos;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableMethodSecurity
public class PedidosSecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/actuator/health/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/pedidos").hasAuthority("SCOPE_pedidos:write")
                .anyRequest().authenticated()
            )
            .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
            .build();
    }
}
```

```bash
cd ~/labs/spring-microservices/aurora-spring-ms
./gradlew :pedidos-service:compileJava
curl -i -X POST http://localhost:8082/api/v1/pedidos
```

```salida
> Task :pedidos-service:compileJava
BUILD SUCCESSFUL

HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer
```

#### Comprueba que funciona

1. Envía `POST http://localhost:8082/api/v1/pedidos` sin cabecera `Authorization`. **Debes ver:** `HTTP/1.1 401 Unauthorized`.
2. Envía la misma petición con un JWT válido que solo tenga el scope `pedidos:read`. **Debes ver:** `HTTP/1.1 403 Forbidden`.
3. **Si no ves eso:** inspecciona el claim `scope` del JWT y recuerda que Spring Security añade automáticamente el prefijo `SCOPE_` al convertir scopes en `GrantedAuthority`.

---

### Tema 2: Propagación de identidad y control de propiedad BOLA en consultas distribuidas · Integración · 45 min

#### Explicación

Validar que el JWT sea auténtico no basta: si un usuario consulta `GET /api/v1/pedidos/{otroId}` y el servicio no verifica que el pedido le pertenece, ocurre una vulnerabilidad **BOLA** (*Broken Object Level Authorization*, OWASP API1:2023).

La regla es directa: el claim `sub` (`jwt.getSubject()`) es la identidad inmutable del dueño. Al crear un pedido estampas `clienteId = jwt.getSubject()`, y en toda consulta o cambio posterior filtras por `(id, clienteId)` devolviendo `404 Not Found` cuando no coincide para no revelar si el ID pertenece a otra persona.

Cuando `pedidos-service` llama a `catalogo-service`, un `ClientHttpRequestInterceptor` en `RestClient` propaga el token `Bearer` (**Token Relay**) manteniendo la trazabilidad del usuario real.

#### Ejemplos

**Recorrido interactivo — del fallo BOLA al filtro por `sub` y Token Relay:**

```animacion
ms07-bola
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Cli["Usuario B (sub=user-b)"] -->|"GET /pedidos/99"| Ped["pedidos-service"]
  Ped -->|"findByIdAndClienteId(99, user-b)"| DB[(PostgreSQL)]
  DB -->|"0 filas"| R404["404 Not Found (sin fuga BOLA)"]
```

**Archivo — `pedidos-service/src/main/java/com/aurora/pedidos/TokenRelayConfig.java`**

```java
package com.aurora.pedidos;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.client.RestClient;

@Configuration
public class TokenRelayConfig {

    @Bean
    RestClient catalogoClient(
            RestClient.Builder builder,
            @Value("${aurora.catalogo.url:http://localhost:8081}") String baseUrl) {
        return builder.baseUrl(baseUrl)
            .requestInterceptor((request, body, execution) -> {
                Authentication auth = SecurityContextHolder.getContext().getAuthentication();
                if (auth instanceof JwtAuthenticationToken jwtAuth) {
                    request.getHeaders().setBearerAuth(jwtAuth.getToken().getTokenValue());
                }
                return execution.execute(request, body);
            })
            .build();
    }
}
```

```bash
curl -i -H "Authorization: Bearer $JWT_USER_B" http://localhost:8082/api/v1/pedidos/99
```

```salida
HTTP/1.1 404 Not Found
```

#### Comprueba que funciona

1. Crea un pedido autenticado como `user-a` y anota su `id`. **Debes ver:** `HTTP/1.1 201 Created`.
2. Consulta ese mismo `id` usando el JWT de `user-b`. **Debes ver:** `HTTP/1.1 404 Not Found` (nunca `200 OK` con datos de `user-a`).
3. **Si no ves eso:** revisa que tu repositorio usa `findByIdAndClienteId(id, jwt.getSubject())` y no `findById(id)` sin filtro de dueño.

---

### Tema 3: Cifrado en tránsito y autenticación mutua de servicios (mTLS) · Integración · 50 min

#### Explicación

En una red de microservicios, **TLS** cifra el tráfico y autentica al servidor; **mTLS** (*mutual TLS*) da un paso más y obliga al cliente (`pedidos-service`) a presentar también su propio certificado firmado por la autoridad certificadora (**CA**) del sistema.

Si un atacante o proceso no autorizado intenta abrir conexión contra `catalogo-service` sin un certificado válido, el handshake TLS se corta antes siquiera de que Spring MVC procese la petición HTTP. Con **Spring Boot SSL Bundles** (`spring.ssl.bundle.pem.*`) y `reload-on-update: true`, puedes rotar certificados en caliente sin reiniciar los contenedores.

#### Ejemplos

**Recorrido interactivo — activar mTLS con SslBundles y recarga en caliente:**

```animacion
ms07-mtls
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Ped["pedidos-service (pedidos.crt + pedidos.key)"] -->|"Handshake mTLS (CA compartida)"| Cat["catalogo-service (client-auth: need)"]
  Ext["Cliente sin certificado"] -->|"Rechazado en capa TLS"| Err["SSL alert: certificate_required"]
```

**Archivo — `catalogo-service/src/main/resources/application-mtls.yml`**

```yaml
server:
  port: 8081
  ssl:
    bundle: interno-mtls
    client-auth: need

spring:
  ssl:
    bundle:
      pem:
        interno-mtls:
          reload-on-update: true
          keystore:
            certificate: file:/app/certs/catalogo.crt
            private-key: file:/app/certs/catalogo.key
          truststore:
            certificate: file:/app/certs/ca.crt
```

```bash
curl -s --cacert certs/ca.crt --cert certs/pedidos.crt --key certs/pedidos.key \
  https://localhost:8081/actuator/health
```

```salida
{"status":"UP"}
```

#### Comprueba que funciona

1. Llama a `https://localhost:8081/actuator/health` pasando `--cacert`, `--cert` y `--key`. **Debes ver:** `{"status":"UP"}`.
2. Comprueba que `reload-on-update: true` permite reemplazar `catalogo.crt` sin reiniciar el proceso Java.
3. **Si no ves eso:** revisa los permisos de `certs/*.key` (`chmod 644` para la llave del servicio dentro de Docker no-root, manteniendo `chmod 600` en `ca.key`).

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si ejecutas `curl -k https://localhost:8081/actuator/health` **sin** pasar `--cert` ni `--key`, ¿devolverá `401 Unauthorized` de Spring o fallará antes en el handshake SSL?
2. **Comprueba:** ejecuta el comando y observa que `client-auth: need` corta la conexión en la capa TLS (`certificate_required`) antes de llegar a HTTP.
