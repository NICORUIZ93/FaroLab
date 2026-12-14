# Módulo 19: Web Services SOAP y WSDL con Spring-WS

**Objetivo:** construir e integrar servicios empresariales **SOAP/WSDL** en `reparto-api` con **Spring-WS** (`spring-boot-starter-web-services`) sobre **Spring Boot 4.2** y **Java 25**, siguiendo el enfoque *contract-first* desde un esquema `guias.xsd`, emitiendo `@SoapFault` semánticos, probando con `MockWebServiceClient` y aislando sistemas legados EJB detrás de adaptadores limpios.

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

Aunque las APIs modernas usan REST, GraphQL o gRPC, los ecosistemas bancarios, aduaneros, aseguradores y muchos ERPs corporativos siguen operando con **SOAP** sobre XML y contratos formales **WSDL/XSD**.

Con **`spring-boot-starter-web-services` (Spring-WS)** expones endpoints SOAP limpios dentro de tu aplicación Spring Boot sin contaminar tu dominio. Mantén siempre la lógica de transporte XML aislada en su paquete (`co.reparto.soap`).

#### Ejemplos

**Recorrido interactivo — aislar SOAP/WSDL en su adaptador y configurar Gradle:**

```animacion
sb18-soap-donde
```

**Entiende cada pieza de Spring-WS:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `spring-boot-starter-web-services` | Trae `MessageDispatcherServlet`, `@Endpoint` y `@PayloadRoot` | Spring no procesa sobres SOAP en `/ws/*` |
| `wsdl4j:wsdl4j` | Permite que `DefaultWsdl11Definition` genere `/ws/guias.wsdl` dinámicamente | `GET /ws/guias.wsdl` falla al arrancar por clase faltante |
| `org.springframework.ws:spring-ws-test` | Aporta `MockWebServiceClient` y aserciones `xpath()` | Tendrías que probar manualmente en SoapUI cada cambio |

**Archivo — `build.gradle.kts` (verificado con Spring Boot 4.2.0 y Java 25)**

```kotlin
dependencies {
    // Habilita MessageDispatcherServlet, @Endpoint y enrutamiento @PayloadRoot
    implementation("org.springframework.boot:spring-boot-starter-web-services")
    // Requerido por DefaultWsdl11Definition para generar /ws/guias.wsdl al vuelo
    implementation("wsdl4j:wsdl4j:1.6.3")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    // Aporta MockWebServiceClient para validar XML SOAP sin servidor HTTP
    testImplementation("org.springframework.ws:spring-ws-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}
```

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Agrega las dependencias de Spring-WS y `wsdl4j` a `build.gradle.kts` y ejecuta `./gradlew compileJava`. **Debes ver:** `BUILD SUCCESSFUL`.
2. Confirma que `org.springframework.ws:spring-ws-test` está en `testImplementation`.
3. **Si no ves eso:** revisa que usas el plugin `io.spring.dependency-management` junto con Spring Boot 4.2.0.

---

### Tema 2: Contrato XSD (`guias.xsd`) y publicación de `/ws/guias.wsdl` · Experto · 25 min

#### Explicación

Spring-WS sigue el principio **contract-first**: primero escribes el esquema XML (`src/main/resources/guias.xsd`) definiendo exactamente los elementos de entrada (`ConsultarGuiaRequest`) y salida (`ConsultarGuiaResponse`) bajo un `targetNamespace` único.

A partir de ese archivo XSD, un bean `DefaultWsdl11Definition` llamado `"guias"` publica automáticamente el descriptor completo en **`GET /ws/guias.wsdl`**, evitando mantener cientos de líneas de WSDL a mano.

#### Ejemplos

**Recorrido interactivo — publicar `/ws/guias.wsdl` automáticamente desde `guias.xsd`:**

```animacion
sb18-soap-xsd
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  XSD["guias.xsd (contrato único)"] --> WSDL["DefaultWsdl11Definition -> /ws/guias.wsdl"]
  ERP["Banco / ERP"] -->|"POST /ws (SOAP Envelope)"| Disp["MessageDispatcherServlet"]
  Disp --> EP["GuiaSoapEndpoint (@PayloadRoot)"]
```

**Archivo — `src/main/resources/guias.xsd`**

```xml
<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema"
           xmlns:tns="http://reparto.co/soap/guias"
           targetNamespace="http://reparto.co/soap/guias"
           elementFormDefault="qualified">

    <xs:element name="ConsultarGuiaRequest">
        <xs:complexType>
            <xs:sequence>
                <xs:element name="numeroGuia" type="xs:string"/>
            </xs:sequence>
        </xs:complexType>
    </xs:element>

    <xs:element name="ConsultarGuiaResponse">
        <xs:complexType>
            <xs:sequence>
                <xs:element name="numeroGuia" type="xs:string"/>
                <xs:element name="estado" type="xs:string"/>
                <xs:element name="cliente" type="xs:string"/>
            </xs:sequence>
        </xs:complexType>
    </xs:element>
</xs:schema>
```

**Archivo — `src/main/java/co/reparto/soap/SoapWebServiceConfig.java`**

```java
package co.reparto.soap;

import org.springframework.boot.web.servlet.ServletRegistrationBean;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.ws.config.annotation.EnableWs;
import org.springframework.ws.transport.http.MessageDispatcherServlet;
import org.springframework.ws.wsdl.wsdl11.DefaultWsdl11Definition;
import org.springframework.xml.xsd.SimpleXsdSchema;
import org.springframework.xml.xsd.XsdSchema;

@EnableWs
@Configuration
public class SoapWebServiceConfig {

    @Bean
    ServletRegistrationBean<MessageDispatcherServlet> messageDispatcherServlet(ApplicationContext context) {
        MessageDispatcherServlet servlet = new MessageDispatcherServlet();
        servlet.setApplicationContext(context);
        servlet.setTransformWsdlLocations(true);
        return new ServletRegistrationBean<>(servlet, "/ws/*");
    }

    @Bean(name = "guias")
    DefaultWsdl11Definition defaultWsdl11Definition(XsdSchema guiasSchema) {
        DefaultWsdl11Definition wsdl = new DefaultWsdl11Definition();
        wsdl.setPortTypeName("GuiasPort");
        wsdl.setLocationUri("/ws");
        wsdl.setTargetNamespace(GuiaSoapEndpoint.NAMESPACE);
        wsdl.setSchema(guiasSchema);
        return wsdl;
    }

    @Bean
    XsdSchema guiasSchema() {
        return new SimpleXsdSchema(new ClassPathResource("guias.xsd"));
    }
}
```

```bash
curl -s http://localhost:8080/ws/guias.wsdl | head -n 2
```

```salida
<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<wsdl:definitions targetNamespace="http://reparto.co/soap/guias">
```

#### Comprueba que funciona

1. Verifica que el nombre del bean `@Bean(name = "guias")` define la URL del WSDL (`/ws/guias.wsdl`).
2. Comprueba que `setTransformWsdlLocations(true)` reescribe automáticamente el host en el WSDL según el servidor donde corre la app.
3. **Si no ves eso:** revisa que `guias.xsd` está en `src/main/resources/` y que la clase lleva `@EnableWs`.

---

### Tema 3: `@Endpoint` y `@PayloadRoot`: XML tipado sin concatenar Strings · Experto · 25 min

#### Explicación

Nunca construyas respuestas SOAP concatenando cadenas (`"<cliente>" + nombre + "</cliente>"`): apenas un cliente se llame `"Distribuidora A&B S.A.S."`, el carácter `&` sin escapar rompe el parser XML del destinatario y además abre vulnerabilidades de inyección XML.

En un `@Endpoint` de Spring-WS, `@PayloadRoot(namespace = NAMESPACE, localPart = "ConsultarGuiaRequest")` enruta el mensaje entrante y al construir los nodos con DOM (o clases JAXB generadas), el serializador escapa automáticamente `&`, `<` y `>` garantizando XML 100 % bien formado.

#### Ejemplos

**Recorrido interactivo — construir respuestas XML seguras con `@Endpoint`:**

```animacion
sb19-soap
```

**Archivo — `src/main/java/co/reparto/soap/GuiaSoapEndpoint.java`**

```java
package co.reparto.soap;

import java.util.Map;
import javax.xml.parsers.DocumentBuilderFactory;
import org.springframework.ws.server.endpoint.annotation.Endpoint;
import org.springframework.ws.server.endpoint.annotation.PayloadRoot;
import org.springframework.ws.server.endpoint.annotation.RequestPayload;
import org.springframework.ws.server.endpoint.annotation.ResponsePayload;
import org.w3c.dom.Document;
import org.w3c.dom.Element;

@Endpoint
public class GuiaSoapEndpoint {

    public static final String NAMESPACE = "http://reparto.co/soap/guias";

    private final Map<String, GuiaInfo> guias = Map.of(
            "G-1001", new GuiaInfo("EN_RUTA", "Distribuidora A&B S.A.S."),
            "G-1002", new GuiaInfo("ENTREGADO", "Ana Gómez"));

    @PayloadRoot(namespace = NAMESPACE, localPart = "ConsultarGuiaRequest")
    @ResponsePayload
    public Element consultar(@RequestPayload Element request) throws Exception {
        String numeroGuia = request.getElementsByTagNameNS(NAMESPACE, "numeroGuia").item(0).getTextContent().trim();
        GuiaInfo info = guias.get(numeroGuia);
        if (info == null) {
            throw new GuiaNoEncontradaException(numeroGuia);
        }

        Document doc = DocumentBuilderFactory.newInstance().newDocumentBuilder().newDocument();
        Element response = doc.createElementNS(NAMESPACE, "ConsultarGuiaResponse");
        agregarElemento(doc, response, "numeroGuia", numeroGuia);
        agregarElemento(doc, response, "estado", info.estado());
        agregarElemento(doc, response, "cliente", info.cliente());
        return response;
    }

    private void agregarElemento(Document doc, Element padre, String nombre, String valor) {
        Element hijo = doc.createElementNS(NAMESPACE, nombre);
        hijo.setTextContent(valor);
        padre.appendChild(hijo);
    }

    private record GuiaInfo(String estado, String cliente) {
    }
}
```

```bash
./gradlew test --tests "*consultaGuiaExistenteYEscapaCaracteresEspecialesXml"
```

```salida
> Task :test

GuiaSoapEndpointTest > consultaGuiaExistenteYEscapaCaracteresEspecialesXml() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `consultaGuiaExistenteYEscapaCaracteresEspecialesXml()`. **Debes ver:** `Distribuidora A&B S.A.S.` serializado y validado sin ningún error XML.
2. Observa que `getElementsByTagNameNS(NAMESPACE, "numeroGuia")` respeta el namespace XML, funcionando sin importar qué prefijo (`gs:`, `ns2:`, etc.) elija el cliente.
3. **Si no ves eso:** revisa que `elementFormDefault="qualified"` está declarado en `guias.xsd`.

---

### Tema 4: Errores de negocio con `@SoapFault(FaultCode.CLIENT)` · Experto · 20 min

#### Explicación

En SOAP los errores viajan como **SOAP Faults** con dos códigos principales: **`CLIENT`** (el consumidor envió un dato inválido o una guía que no existe, equivalente a `4xx`) y **`SERVER`** (fallo interno nuestro, equivalente a `5xx`).

Si lanzas un `IllegalArgumentException` sin anotar, Spring-WS devuelve un `SERVER` fault por defecto. Anotando tu excepción de dominio `GuiaNoEncontradaException` con **`@SoapFault(faultCode = FaultCode.CLIENT)`**, informas con precisión al sistema bancario o ERP que no debe reintentar una guía inexistente.

#### Ejemplos

**Recorrido interactivo — distinguir `FaultCode.CLIENT` de `SERVER`:**

```animacion
sb18-soap-faults
```

**Archivo — `src/main/java/co/reparto/soap/GuiaNoEncontradaException.java`**

```java
package co.reparto.soap;

import org.springframework.ws.soap.server.endpoint.annotation.FaultCode;
import org.springframework.ws.soap.server.endpoint.annotation.SoapFault;

// Indica error del consumidor (4xx) para que el cliente no reintente la guía
@SoapFault(faultCode = FaultCode.CLIENT)
public class GuiaNoEncontradaException extends RuntimeException {

    // Mensaje limpio de negocio sin exponer detalles internos ni stack trace
    public GuiaNoEncontradaException(String numeroGuia) {
        super("Guía no encontrada: " + numeroGuia);
    }
}
```

```bash
./gradlew test --tests "*guiaInexistenteDevuelveSoapFault"
```

```salida
> Task :test

GuiaSoapEndpointTest > guiaInexistenteDevuelveSoapFault() PASSED

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `guiaInexistenteDevuelveSoapFault()`. **Debes ver:** `PASSED` validando el `CLIENT` fault con mensaje `"Guía no encontrada: G-9999"`.
2. Evita exponer trazas de pila (*stack traces*) dentro de los mensajes de SOAP Fault en producción.
3. **Si no ves eso:** revisa que importaste `org.springframework.ws.soap.server.endpoint.annotation.SoapFault`.

---

### Tema 5: Prueba en caliente (`bootRun` + `curl`) y regresión con `MockWebServiceClient` · Experto · 25 min

#### Explicación

Igual que `MockMvc` prueba controladores REST sin abrir puertos, **`MockWebServiceClient`** de `spring-ws-test` envía payloads XML completos contra tu `ApplicationContext` y valida la respuesta con expresiones **XPath** (`xpath(...)`) y matchers de fallos (`noFault()`, `clientOrSenderFault(...)`).

#### Ejemplos

**Recorrido interactivo — probar éxito, escape `&` y SOAP Fault con `MockWebServiceClient`:**

```animacion
sb18-soap-testing
```

**Archivo — `src/test/java/co/reparto/soap/GuiaSoapEndpointTest.java`**

```java
package co.reparto.soap;

import static org.springframework.ws.test.server.RequestCreators.withPayload;
import static org.springframework.ws.test.server.ResponseMatchers.clientOrSenderFault;
import static org.springframework.ws.test.server.ResponseMatchers.noFault;
import static org.springframework.ws.test.server.ResponseMatchers.xpath;

import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.ws.test.server.MockWebServiceClient;
import org.springframework.xml.transform.StringSource;

@SpringBootTest
class GuiaSoapEndpointTest {

    @Autowired
    private ApplicationContext applicationContext;

    private MockWebServiceClient mockClient;

    @BeforeEach
    void crearClienteSoap() {
        mockClient = MockWebServiceClient.createClient(applicationContext);
    }

    @Test
    void consultaGuiaExistenteYEscapaCaracteresEspecialesXml() {
        StringSource peticion = new StringSource("""
                <gs:ConsultarGuiaRequest xmlns:gs="http://reparto.co/soap/guias">
                    <gs:numeroGuia>G-1001</gs:numeroGuia>
                </gs:ConsultarGuiaRequest>
                """);

        mockClient.sendRequest(withPayload(peticion))
                .andExpect(noFault())
                .andExpect(xpath("/gs:ConsultarGuiaResponse/gs:estado",
                        Map.of("gs", GuiaSoapEndpoint.NAMESPACE)).evaluatesTo("EN_RUTA"))
                .andExpect(xpath("/gs:ConsultarGuiaResponse/gs:cliente",
                        Map.of("gs", GuiaSoapEndpoint.NAMESPACE)).evaluatesTo("Distribuidora A&B S.A.S."));
    }

    @Test
    void guiaInexistenteDevuelveSoapFault() {
        StringSource peticion = new StringSource("""
                <gs:ConsultarGuiaRequest xmlns:gs="http://reparto.co/soap/guias">
                    <gs:numeroGuia>G-9999</gs:numeroGuia>
                </gs:ConsultarGuiaRequest>
                """);

        mockClient.sendRequest(withPayload(peticion))
                .andExpect(clientOrSenderFault("Guía no encontrada: G-9999"));
    }
}
```

```bash
# Prueba en caliente — Terminal 1: arranca el servidor SOAP real
./gradlew bootRun

# Terminal 2: descarga el WSDL y envía sobres SOAP reales (G-1001 válido y G-9999 inexistente)
curl -s http://localhost:8080/ws/guias.wsdl | head -n 2

curl -s -X POST http://localhost:8080/ws -H "Content-Type: text/xml; charset=utf-8" \
  -d '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:gs="http://reparto.co/soap/guias"><soapenv:Header/><soapenv:Body><gs:ConsultarGuiaRequest><gs:numeroGuia>G-1001</gs:numeroGuia></gs:ConsultarGuiaRequest></soapenv:Body></soapenv:Envelope>'

curl -s -X POST http://localhost:8080/ws -H "Content-Type: text/xml; charset=utf-8" \
  -d '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:gs="http://reparto.co/soap/guias"><soapenv:Header/><soapenv:Body><gs:ConsultarGuiaRequest><gs:numeroGuia>G-9999</gs:numeroGuia></gs:ConsultarGuiaRequest></soapenv:Body></soapenv:Envelope>'
```

```salida
=== GET /ws/guias.wsdl ===
<?xml version="1.0" encoding="UTF-8" standalone="no"?><wsdl:definitions xmlns:wsdl="http://schemas.xmlsoap.org/wsdl/" targetNamespace="http://reparto.co/soap/guias">

=== POST /ws (G-1001 — observa el escape automático A&amp;B) ===
<SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/"><SOAP-ENV:Header/><SOAP-ENV:Body><ConsultarGuiaResponse xmlns="http://reparto.co/soap/guias"><numeroGuia>G-1001</numeroGuia><estado>EN_RUTA</estado><cliente>Distribuidora A&amp;B S.A.S.</cliente></ConsultarGuiaResponse></SOAP-ENV:Body></SOAP-ENV:Envelope>

=== POST /ws (G-9999 — SOAP Fault semántico CLIENT) ===
<SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/"><SOAP-ENV:Header/><SOAP-ENV:Body><SOAP-ENV:Fault><faultcode>SOAP-ENV:Client</faultcode><faultstring xml:lang="en">Guía no encontrada: G-9999</faultstring></SOAP-ENV:Fault></SOAP-ENV:Body></SOAP-ENV:Envelope>
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test`. **Debes ver:** las 2 pruebas SOAP en verde en ~4 segundos.
2. Fíjate en el mapa `Map.of("gs", GuiaSoapEndpoint.NAMESPACE)` pasado a `xpath(...)`: es indispensable para que el evaluador XPath resuelva los nodos con namespace.
3. **Si no ves eso:** revisa que la clase principal `@SpringBootApplication` está en el paquete `co.reparto.soap`.

---

### Tema 6: El error más común: `targetNamespace` desigual y acoplamiento a EJB · Experto · 15 min

#### Explicación

El fallo número uno en Spring-WS es un desajuste de un solo carácter en el `targetNamespace` (por ejemplo `"http://reparto.co/soap/guias"` en el XSD frente a `"http://reparto.co/soap/guias/"` con barra final en `@PayloadRoot`): Spring-WS responde `No endpoint mapping found` aunque el nombre del elemento coincida.

Respecto a sistemas legados **EJB / Jakarta EE** (WildFly / JNDI) que todavía conviven con SOAP en grandes empresas: nunca inicies un proyecto nuevo en EJB ni inyectes llamadas JNDI dentro de tus servicios de dominio. Envuélvelos detrás de un adaptador HTTP o una cola de mensajería para mantener `reparto-api` independiente.

#### Ejemplos

**Recorrido interactivo — centralizar `NAMESPACE` en una constante única:**

```animacion
sb18-soap-error-ns
```

```bash
# Prueba en caliente — Terminal 1: arranca el servidor SOAP real
./gradlew bootRun

# Terminal 2: descarga el WSDL y envía sobres SOAP reales (G-1001 válido y G-9999 inexistente)
curl -s http://localhost:8080/ws/guias.wsdl | head -n 2

curl -s -X POST http://localhost:8080/ws -H "Content-Type: text/xml; charset=utf-8" \
  -d '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:gs="http://reparto.co/soap/guias"><soapenv:Header/><soapenv:Body><gs:ConsultarGuiaRequest><gs:numeroGuia>G-1001</gs:numeroGuia></gs:ConsultarGuiaRequest></soapenv:Body></soapenv:Envelope>'

curl -s -X POST http://localhost:8080/ws -H "Content-Type: text/xml; charset=utf-8" \
  -d '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:gs="http://reparto.co/soap/guias"><soapenv:Header/><soapenv:Body><gs:ConsultarGuiaRequest><gs:numeroGuia>G-9999</gs:numeroGuia></gs:ConsultarGuiaRequest></soapenv:Body></soapenv:Envelope>'
```

```salida
=== GET /ws/guias.wsdl ===
<?xml version="1.0" encoding="UTF-8" standalone="no"?><wsdl:definitions xmlns:wsdl="http://schemas.xmlsoap.org/wsdl/" targetNamespace="http://reparto.co/soap/guias">

=== POST /ws (G-1001 — observa el escape automático A&amp;B) ===
<SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/"><SOAP-ENV:Header/><SOAP-ENV:Body><ConsultarGuiaResponse xmlns="http://reparto.co/soap/guias"><numeroGuia>G-1001</numeroGuia><estado>EN_RUTA</estado><cliente>Distribuidora A&amp;B S.A.S.</cliente></ConsultarGuiaResponse></SOAP-ENV:Body></SOAP-ENV:Envelope>

=== POST /ws (G-9999 — SOAP Fault semántico CLIENT) ===
<SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/"><SOAP-ENV:Header/><SOAP-ENV:Body><SOAP-ENV:Fault><faultcode>SOAP-ENV:Client</faultcode><faultstring xml:lang="en">Guía no encontrada: G-9999</faultstring></SOAP-ENV:Fault></SOAP-ENV:Body></SOAP-ENV:Envelope>
```

#### Comprueba que funciona

1. Comprueba que `GuiaSoapEndpoint.NAMESPACE` es la única constante referenciada en `SoapWebServiceConfig`, `GuiaSoapEndpoint` y `GuiaSoapEndpointTest`.
2. Revisa que `guias.xsd` declara exactamente la misma URI sin barra final extra.
3. **Si no ves eso:** activa logging `org.springframework.ws.server.MessageTracing` para inspeccionar el sobre XML exacto recibido.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `GuiaNoEncontradaException` comentas `@SoapFault(faultCode = FaultCode.CLIENT)` y ejecutas `./gradlew test`, ¿qué pasará con `guiaInexistenteDevuelveSoapFault()`?
2. **Comprueba:** fallará porque Spring-WS emitirá un `SERVER` fault en lugar de `CLIENT`; restaura `@SoapFault(faultCode = FaultCode.CLIENT)` y vuelve a ver verde.

**Para ir más allá:** consulta la documentación oficial de [Spring Web Services](https://docs.spring.io/spring-ws/docs/current/reference/html/).
