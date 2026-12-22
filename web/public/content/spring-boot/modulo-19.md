# Módulo 19: Web Services SOAP y WSDL con Spring-WS

**Objetivo:** publicar en `reparto-api` un servicio **SOAP** (el estándar XML de las integraciones empresariales) con **Spring-WS**, empezando por el contrato: un esquema `guias.xsd` del que sale solo el archivo `guias.wsdl`. Recibir sobres reales con `curl`, devolver errores SOAP (*faults*) con sentido y probarlo todo con pruebas automáticas.

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Necesitas JDK 25 (capítulo 0, tema 1) y `curl`.

**Para practicar:** un proyecto nuevo `reparto-api` (mismo nombre y paquete `co.reparto.api`) dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/spring-boot/aurora`.

**Vienes de:** [Módulo 18: gRPC y Protocol Buffers sobre HTTP/2](/curso/spring-boot/18).

**Sigues con:** [Módulo 20: Integración con IA y modelos LLM locales (Ollama)](/curso/spring-boot/20).

## Aprende construyendo

### Tema 1: Dónde estamos: un proyecto nuevo · Básico · 10 min

#### Explicación

**SOAP** es el protocolo XML que usan bancos, aseguradoras, transportadoras y entidades del Estado. Un cliente envía un «sobre» XML y el servidor devuelve otro. No es tan cómodo como REST, pero es un estándar que sigue vivo, y tarde o temprano hay que integrarse con uno.

**Para qué sirve:** en Reparto, un cliente corporativo consulta el estado de una guía (el envío) desde su sistema antiguo, que solo habla SOAP. Tu servicio le responde en su formato, con un contrato exacto.

**Cómo se hace:** el enfoque es *contract-first*: primero se escribe el contrato en un archivo `.xsd` (qué elementos existen y qué contienen) y de él se publica automáticamente un `.wsdl`, el documento donde el cliente descubre qué operaciones hay y dónde llamarlas. Generas un proyecto con la dependencia `web-services`.

**Por qué funciona:** el generador oficial (`start.spring.io`) devuelve el proyecto Gradle completo con Spring-WS ya incluido, junto a un servidor web (Tomcat) en el puerto 8080.

#### Ejemplos

```animacion
sb18-soap-donde
```

**Ejemplo 1 · Generar el proyecto**

```bash
curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d dependencies=web-services -o reparto-api.zip
unzip -q reparto-api.zip -d reparto-api
cd reparto-api
find . -type f -not -path './gradle/*' | sort
```

```salida
./.gitattributes
./.gitignore
./HELP.md
./build.gradle.kts
./gradlew
./gradlew.bat
./settings.gradle.kts
./src/main/java/co/reparto/api/RepartoApiApplication.java
./src/main/resources/application.properties
./src/test/java/co/reparto/api/RepartoApiApplicationTests.java
```

**Ejemplo 2 · Las dependencias que se generaron**

```bash
sed -n '/^dependencies/,/^}/p' build.gradle.kts
```

```salida
dependencies {
	implementation("org.springframework.boot:spring-boot-starter-webservices")
	testImplementation("org.springframework.boot:spring-boot-starter-webservices-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}
```

Entiende cada pieza antes de seguir:

| Dependencia | Para qué existe | Qué pasa si falta |
|---|---|---|
| `spring-boot-starter-webservices` | Spring-WS, el servidor web y JAXB (convierte clases Java a XML y al revés) | No existen `@Endpoint` ni `MessageDispatcherServlet` |
| `spring-boot-starter-webservices-test` | `MockWebServiceClient` para pruebas (tema 5) | No puedes escribir las pruebas del tema 5 |

Falta una dependencia que el generador **no** agrega y que el tema 2 te hará descubrir: `wsdl4j`.

**Ejemplo 3 · Comprobar que compila**

```bash
./gradlew -q compileJava && echo "compila bien"
```

```salida
compila bien
```

#### Comprueba que funciona

1. Lista los archivos. Debes ver: `./src/main/java/co/reparto/api/RepartoApiApplication.java`.
2. Mira las dependencias. Debes ver: `spring-boot-starter-webservices`.
3. Compila. Debes ver: `compila bien`.

**Si no ves eso:** `unzip: command not found` → instala `unzip`. Gradle se queja de la versión de Java → `java -version` debe decir 25; si no, apunta `JAVA_HOME` al JDK 25. Falta `spring-boot-starter-webservices` → generaste con otra dependencia; repite con `dependencies=web-services`.

### Tema 2: El contrato XSD y el WSDL que se publica solo · Intermedio · 25 min

#### Explicación

El esquema (`guias.xsd`) describe los mensajes: una petición `ConsultarGuiaRequest` con el número de guía, y una respuesta `ConsultarGuiaResponse` con número, estado y destino. Todo vive dentro de un **espacio de nombres** (`http://reparto.co/guias`): una etiqueta de apellido que evita confundir tus elementos con los de otro servicio. El espacio de nombres es una cadena de texto, no tiene que ser una página real.

**Para qué sirve:** el cliente recibe el WSDL y, con una herramienta, genera su propio código para llamarte sin leer ninguna documentación aparte.

**Cómo se hace:** se escribe el XSD y una clase de configuración que (1) registra el servlet que recibe los sobres en `/ws/*`, (2) carga el XSD y (3) define un `DefaultWsdl11Definition`, que genera el WSDL leyendo el XSD. Por convención, las operaciones salen de los pares `XxxRequest`/`XxxResponse`.

**Por qué funciona:** Spring-WS da por hecho que cada elemento que termina en `Request` es una entrada y el `Response` con el mismo prefijo es su salida; con eso arma `portType`, `binding` y `service` sin que los escribas.

#### Ejemplos

```animacion
sb18-soap-xsd
```

**Ejemplo 1 · El contrato**

`reparto-api/src/main/resources/guias.xsd`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema"
           xmlns:g="http://reparto.co/guias"
           targetNamespace="http://reparto.co/guias"
           elementFormDefault="qualified">

  <xs:element name="ConsultarGuiaRequest">
    <xs:complexType>
      <xs:sequence>
        <xs:element name="numero" type="xs:string"/>
      </xs:sequence>
    </xs:complexType>
  </xs:element>

  <xs:element name="ConsultarGuiaResponse">
    <xs:complexType>
      <xs:sequence>
        <xs:element name="numero" type="xs:string"/>
        <xs:element name="estado" type="xs:string"/>
        <xs:element name="destino" type="xs:string"/>
      </xs:sequence>
    </xs:complexType>
  </xs:element>
</xs:schema>
```

**Ejemplo 2 · El espacio de nombres, en un solo lugar**

El mismo texto se usará en varias clases; se escribe una vez y todo lo demás lo reutiliza.

`reparto-api/src/main/java/co/reparto/api/GuiasNs.java`

```java
package co.reparto.api;

/** El espacio de nombres del contrato: se escribe UNA sola vez y todo lo demás lo usa. */
public final class GuiasNs {

	public static final String NAMESPACE = "http://reparto.co/guias";

	private GuiasNs() {
	}
}
```

**Ejemplo 3 · La configuración que publica el WSDL**

`reparto-api/src/main/java/co/reparto/api/SoapConfig.java`

```java
package co.reparto.api;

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
public class SoapConfig {

	@Bean
	ServletRegistrationBean<MessageDispatcherServlet> messageDispatcherServlet(ApplicationContext contexto) {
		MessageDispatcherServlet servlet = new MessageDispatcherServlet();
		servlet.setApplicationContext(contexto);
		servlet.setTransformWsdlLocations(true); // el WSDL muestra la URL por la que lo pediste
		return new ServletRegistrationBean<>(servlet, "/ws/*");
	}

	@Bean
	XsdSchema guiasSchema() {
		return new SimpleXsdSchema(new ClassPathResource("guias.xsd"));
	}

	// Publica /ws/guias.wsdl (el nombre del bean, "guias", es el nombre del archivo), generado a partir del XSD.
	@Bean(name = "guias")
	DefaultWsdl11Definition guiasWsdl(XsdSchema guiasSchema) {
		DefaultWsdl11Definition wsdl = new DefaultWsdl11Definition();
		wsdl.setPortTypeName("GuiasPort");
		wsdl.setLocationUri("/ws");
		wsdl.setTargetNamespace(GuiasNs.NAMESPACE);
		wsdl.setSchema(guiasSchema);
		return wsdl;
	}
}
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@EnableWs` | Enciende Spring-WS | Los `@Endpoint` se ignoran |
| `MessageDispatcherServlet` en `/ws/*` | Recibe los sobres y los reparte | No hay URL donde llamar |
| `setTransformWsdlLocations(true)` | Escribe en el WSDL la URL real de quien lo pidió | El WSDL trae una URL fija que puede no ser alcanzable |
| `@Bean(name = "guias")` | El nombre del bean es el nombre del archivo `.wsdl` | `/ws/guias.wsdl` da 404 |
| `setSchema(...)` | El XSD del que sale todo | No hay tipos que publicar |

**Ejemplo 4 · Primer intento de arrancar: falla**

```bash
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "Started RepartoApi\|APPLICATION FAILED\|Application run failed" ../app.log; do sleep 2; done
grep -o "NoClassDefFoundError: [A-Za-z/]*" ../app.log | head -1
```

```salida
NoClassDefFoundError: javax/wsdl/extensions/ExtensibilityElement
```

El generador de WSDL de Spring necesita una librería pequeña que el starter no trae: **wsdl4j**. Se agrega y se arranca otra vez:

```bash
sed -i 's|\timplementation("org.springframework.boot:spring-boot-starter-webservices")|&\n\timplementation("wsdl4j:wsdl4j")|' build.gradle.kts
grep -c wsdl4j build.gradle.kts
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "Started RepartoApi\|APPLICATION FAILED\|Application run failed" ../app.log; do sleep 2; done
grep -o "Started RepartoApi" ../app.log
```

```salida
1
Started RepartoApi
```

**Ejemplo 5 · El WSDL generado**

```bash
curl -s localhost:8080/ws/guias.wsdl | grep -E 'operation name|portType name|soap:address|<wsdl:service'
```

```salida
  <wsdl:portType name="GuiasPort">
    <wsdl:operation name="ConsultarGuia">
    <wsdl:operation name="ConsultarGuia">
  <wsdl:service name="GuiasPortService">
      <soap:address location="http://localhost:8080/ws"/>
```

Mira la línea `soap:address`: es la URL por la que lo pediste (`localhost:8080`), gracias a `setTransformWsdlLocations(true)`.

#### Comprueba que funciona

1. Con el primer intento (sin `wsdl4j`), el arranque falla. Debes ver: `NoClassDefFoundError: javax/wsdl/extensions/ExtensibilityElement`.
2. Agrega `wsdl4j` y arranca. Debes ver: `Started RepartoApi...`.
3. Pide `/ws/guias.wsdl`. Debes ver: `operation name="ConsultarGuia"` y `location="http://localhost:8080/ws"`.
4. Rompe y comprueba: pide `/ws/otro.wsdl`. Debes ver: `405` (esa ruta no existe como WSDL y el servlet solo acepta `POST`; el nombre del bean es el nombre del archivo).

**Si no ves eso:** `404` en `/ws/guias.wsdl` → el bean no se llama `guias` o el servlet no está en `/ws/*`. `Port 8080 was already in use` → otra copia sigue corriendo; ciérrala con `pkill -f RepartoApiApplication`.

### Tema 3: El `@Endpoint`: XML tipado sin concatenar Strings · Avanzado · 30 min

#### Explicación

El WSDL ya se publica; falta el código que atiende los sobres. Se escribe una clase `@Endpoint` con un método marcado `@PayloadRoot` (qué elemento atiende). Spring convierte el XML en un objeto Java y el objeto de respuesta en XML.

**Para qué sirve:** concatenar texto para armar XML (`"<destino>" + dir + "</destino>"`) rompe en cuanto una dirección tiene `&` o `<`; con objetos, la conversión escapa todo bien.

**Cómo se hace:** dos clases con anotaciones de JAXB (`@XmlRootElement`) para la petición y la respuesta; un archivo `package-info.java` que declara que los hijos también llevan el espacio de nombres; el `@Endpoint`; y un `Jaxb2Marshaller` registrado en la configuración, que es quien hace la conversión.

**Por qué funciona:** `@PayloadRoot(namespace, localPart)` dice «atiende los sobres cuyo primer elemento sea este». `@RequestPayload` y `@ResponsePayload` marcan el objeto que entra y el que sale.

#### Ejemplos

```animacion
sb19-soap
```

**Ejemplo 1 · Los dos mensajes**

`reparto-api/src/main/java/co/reparto/api/ConsultarGuiaRequest.java`

```java
package co.reparto.api;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlRootElement;

@XmlRootElement(name = "ConsultarGuiaRequest", namespace = GuiasNs.NAMESPACE)
@XmlAccessorType(XmlAccessType.FIELD)
public class ConsultarGuiaRequest {

	private String numero;

	public String getNumero() {
		return numero;
	}

	public void setNumero(String numero) {
		this.numero = numero;
	}
}
```

`reparto-api/src/main/java/co/reparto/api/ConsultarGuiaResponse.java`

```java
package co.reparto.api;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlRootElement;

@XmlRootElement(name = "ConsultarGuiaResponse", namespace = GuiasNs.NAMESPACE)
@XmlAccessorType(XmlAccessType.FIELD)
public class ConsultarGuiaResponse {

	private String numero;
	private String estado;
	private String destino;

	public ConsultarGuiaResponse() {
	}

	public ConsultarGuiaResponse(String numero, String estado, String destino) {
		this.numero = numero;
		this.estado = estado;
		this.destino = destino;
	}

	public String getNumero() {
		return numero;
	}

	public String getEstado() {
		return estado;
	}

	public String getDestino() {
		return destino;
	}
}
```

**Ejemplo 2 · El espacio de nombres de los hijos**

`reparto-api/src/main/java/co/reparto/api/package-info.java`

```java
// Los hijos (numero, estado, destino) viven en el mismo espacio de nombres que el contrato (elementFormDefault="qualified").
@XmlSchema(namespace = GuiasNs.NAMESPACE, elementFormDefault = XmlNsForm.QUALIFIED)
package co.reparto.api;

import jakarta.xml.bind.annotation.XmlNsForm;
import jakarta.xml.bind.annotation.XmlSchema;
```

**Ejemplo 3 · El endpoint**

`reparto-api/src/main/java/co/reparto/api/GuiaEndpoint.java`

```java
package co.reparto.api;

import java.util.Map;

import org.springframework.ws.server.endpoint.annotation.Endpoint;
import org.springframework.ws.server.endpoint.annotation.PayloadRoot;
import org.springframework.ws.server.endpoint.annotation.RequestPayload;
import org.springframework.ws.server.endpoint.annotation.ResponsePayload;

@Endpoint
public class GuiaEndpoint {

	private static final Map<String, ConsultarGuiaResponse> GUIAS = Map.of(
			"G-1001", new ConsultarGuiaResponse("G-1001", "EN_RUTA", "Calle 72 # 10-34, Bogotá"),
			"G-1002", new ConsultarGuiaResponse("G-1002", "ENTREGADA", "Carrera 15 # 85-20 & Local 3, Bogotá"));

	@PayloadRoot(namespace = GuiasNs.NAMESPACE, localPart = "ConsultarGuiaRequest")
	@ResponsePayload
	public ConsultarGuiaResponse consultar(@RequestPayload ConsultarGuiaRequest peticion) {
		ConsultarGuiaResponse guia = GUIAS.get(peticion.getNumero());
		if (guia == null) {
			throw new GuiaNoEncontradaException(peticion.getNumero());
		}
		return guia;
	}
}
```

Y la excepción que lanza cuando la guía no existe (el tema 4 explica qué hace, pero el endpoint la necesita para compilar):

`reparto-api/src/main/java/co/reparto/api/GuiaNoEncontradaException.java`

```java
package co.reparto.api;

import org.springframework.ws.soap.server.endpoint.annotation.FaultCode;
import org.springframework.ws.soap.server.endpoint.annotation.SoapFault;

// FaultCode.CLIENT = "la petición está mal / lo pedido no existe" (equivale a un 4xx).
@SoapFault(faultCode = FaultCode.CLIENT)
public class GuiaNoEncontradaException extends RuntimeException {

	public GuiaNoEncontradaException(String numero) {
		super("La guía " + numero + " no existe");
	}
}
```

**Ejemplo 4 · La configuración, ahora con el convertidor**

Es el mismo archivo del tema 2, con tres añadidos al final: el `Jaxb2Marshaller` y los dos métodos que lo conectan a Spring-WS.

`reparto-api/src/main/java/co/reparto/api/SoapConfig.java`

```java
package co.reparto.api;

import java.util.List;

import org.springframework.boot.web.servlet.ServletRegistrationBean;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.oxm.jaxb.Jaxb2Marshaller;
import org.springframework.ws.config.annotation.EnableWs;
import org.springframework.ws.config.annotation.WsConfigurer;
import org.springframework.ws.server.endpoint.adapter.method.MarshallingPayloadMethodProcessor;
import org.springframework.ws.server.endpoint.adapter.method.MethodArgumentResolver;
import org.springframework.ws.server.endpoint.adapter.method.MethodReturnValueHandler;
import org.springframework.ws.transport.http.MessageDispatcherServlet;
import org.springframework.ws.wsdl.wsdl11.DefaultWsdl11Definition;
import org.springframework.xml.xsd.SimpleXsdSchema;
import org.springframework.xml.xsd.XsdSchema;

@EnableWs
@Configuration
public class SoapConfig implements WsConfigurer {

	@Bean
	ServletRegistrationBean<MessageDispatcherServlet> messageDispatcherServlet(ApplicationContext contexto) {
		MessageDispatcherServlet servlet = new MessageDispatcherServlet();
		servlet.setApplicationContext(contexto);
		servlet.setTransformWsdlLocations(true); // el WSDL muestra la URL por la que lo pediste
		return new ServletRegistrationBean<>(servlet, "/ws/*");
	}

	@Bean
	XsdSchema guiasSchema() {
		return new SimpleXsdSchema(new ClassPathResource("guias.xsd"));
	}

	// Publica /ws/guias.wsdl (el nombre del bean, "guias", es el nombre del archivo), generado a partir del XSD.
	@Bean(name = "guias")
	DefaultWsdl11Definition guiasWsdl(XsdSchema guiasSchema) {
		DefaultWsdl11Definition wsdl = new DefaultWsdl11Definition();
		wsdl.setPortTypeName("GuiasPort");
		wsdl.setLocationUri("/ws");
		wsdl.setTargetNamespace(GuiasNs.NAMESPACE);
		wsdl.setSchema(guiasSchema);
		return wsdl;
	}

	@Bean
	Jaxb2Marshaller marshaller() {
		Jaxb2Marshaller marshaller = new Jaxb2Marshaller();
		marshaller.setClassesToBeBound(ConsultarGuiaRequest.class, ConsultarGuiaResponse.class);
		return marshaller;
	}

	@Override
	public void addArgumentResolvers(List<MethodArgumentResolver> argumentResolvers) {
		argumentResolvers.add(new MarshallingPayloadMethodProcessor(marshaller()));
	}

	@Override
	public void addReturnValueHandlers(List<MethodReturnValueHandler> returnValueHandlers) {
		returnValueHandlers.add(new MarshallingPayloadMethodProcessor(marshaller()));
	}
}
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@Endpoint` | Marca la clase como atendedora de sobres | Spring-WS no la encuentra |
| `@PayloadRoot` | Qué elemento XML atiende el método | El sobre no llega a ningún método (404) |
| `@RequestPayload` / `@ResponsePayload` | Marcan el objeto que entra y el que sale | Spring no sabe qué convertir |
| `Jaxb2Marshaller` + los dos métodos | Quien convierte XML ↔ objeto | Falla porque no hay quien entienda tus clases |
| `package-info.java` | Los hijos llevan el espacio de nombres | `numero` llega vacío (tema 6) |

**Ejemplo 5 · Un sobre real**

El sobre se guarda en un archivo para poder reutilizarlo.

`reparto-api/sobres/consulta.xml`

```xml
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:g="http://reparto.co/guias">
  <soapenv:Body>
    <g:ConsultarGuiaRequest><g:numero>G-1002</g:numero></g:ConsultarGuiaRequest>
  </soapenv:Body>
</soapenv:Envelope>
```

Se reinicia el servidor y se envía:

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "Started RepartoApi\|APPLICATION FAILED\|Application run failed" ../app.log; do sleep 2; done; echo "arrancó"
curl -s -w '\nHTTP %{http_code}\n' -H 'Content-Type: text/xml; charset=utf-8' -d @sobres/consulta.xml localhost:8080/ws
```

```salida
arrancó
<SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/"><SOAP-ENV:Header/><SOAP-ENV:Body><ns2:ConsultarGuiaResponse xmlns:ns2="http://reparto.co/guias"><ns2:numero>G-1002</ns2:numero><ns2:estado>ENTREGADA</ns2:estado><ns2:destino>Carrera 15 # 85-20 &amp; Local 3, Bogotá</ns2:destino></ns2:ConsultarGuiaResponse></SOAP-ENV:Body></SOAP-ENV:Envelope>
HTTP 200
```

La dirección tenía un `&` («Local 3») y en la respuesta viaja como `&amp;`: la conversión lo escapó sola. Con texto concatenado, ese `&` habría roto el XML.

#### Comprueba que funciona

1. Con el servidor corriendo, envía el sobre del Ejemplo 5. Debes ver: `HTTP 200` y `<ns2:estado>ENTREGADA</ns2:estado>`.
2. Debes ver en el destino: `Local 3` precedido de `&amp;`.
3. Rompe y comprueba: manda una petición `GET` simple a `/ws` (`curl -s -o /dev/null -w '%{http_code}' localhost:8080/ws`). Debes ver: `405`: SOAP solo acepta `POST`.

**Si no ves eso:** `HTTP 404` con una guía válida → el espacio de nombres del sobre no es exactamente `http://reparto.co/guias` (tema 6). `HTTP 500` con `Server` → mira el tema 6. `Unsupported Media Type` → olvidaste `Content-Type: text/xml`.

### Tema 4: Errores de negocio con `@SoapFault` · Intermedio · 20 min

#### Explicación

Cuando la guía no existe, no se devuelve un XML inventado ni un texto: SOAP tiene su propio mecanismo de error, el *fault*, con un código que dice de quién es la culpa.

**Para qué sirve:** quien llama puede reaccionar por programa: `Client` significa «lo que pediste está mal o no existe, no reintentes igual»; `Server` significa «falló algo mío, puedes reintentar».

**Cómo se hace:** una excepción propia con `@SoapFault(faultCode = FaultCode.CLIENT)`. Spring-WS la convierte en el fault; el mensaje de la excepción pasa a ser el `faultstring`.

**Por qué funciona:** Spring-WS busca la anotación `@SoapFault` en cualquier excepción que salga del endpoint. Las que no la tienen salen como `Server`, que para el cliente significa «falló algo del lado del servidor».

#### Ejemplos

```animacion
sb18-soap-faults
```

**Ejemplo 1 · La excepción**

La creaste en el tema 3 (el endpoint la lanza y necesita que exista para compilar). Aquí se explica qué hace cada pieza:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@SoapFault(faultCode = FaultCode.CLIENT)` | Convierte la excepción en un fault de SOAP con código `Client` | Sale como fault `Server`: el cliente cree que fue culpa tuya y puede reintentar |
| `extends RuntimeException` | Se puede lanzar desde el endpoint sin declarar nada | No compila o hay que declarar `throws` por todos lados |
| `super("La guía ... no existe")` | El texto pasa a ser el `faultstring` que lee el cliente | El cliente recibe un fault sin explicación |

El endpoint del tema 3 la lanza si el número no está.

**Ejemplo 2 · Pedir una guía que no existe**

`reparto-api/sobres/no-existe.xml`

```xml
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:g="http://reparto.co/guias">
  <soapenv:Body>
    <g:ConsultarGuiaRequest><g:numero>G-9999</g:numero></g:ConsultarGuiaRequest>
  </soapenv:Body>
</soapenv:Envelope>
```

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "Started RepartoApi\|APPLICATION FAILED\|Application run failed" ../app.log; do sleep 2; done; echo "arrancó"
curl -s -w '\nHTTP %{http_code}\n' -H 'Content-Type: text/xml; charset=utf-8' -d @sobres/no-existe.xml localhost:8080/ws
```

```salida
arrancó
<SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/"><SOAP-ENV:Header/><SOAP-ENV:Body><SOAP-ENV:Fault><faultcode>SOAP-ENV:Client</faultcode><faultstring xml:lang="en">La guía G-9999 no existe</faultstring></SOAP-ENV:Fault></SOAP-ENV:Body></SOAP-ENV:Envelope>
HTTP 500
```

Dos cosas para notar: `faultcode` es `SOAP-ENV:Client`, y el HTTP es `500`. En SOAP 1.1 **todo** fault viaja con HTTP 500, también los del cliente; quien decide es el `faultcode`, no el estado HTTP.

#### Comprueba que funciona

1. Envía `sobres/no-existe.xml`. Debes ver: `<faultcode>SOAP-ENV:Client</faultcode>` y `La guía G-9999 no existe`.
2. Envía `sobres/consulta.xml` (guía existente). Debes ver: `HTTP 200`, sin fault.
3. Rompe y comprueba: quita la anotación `@SoapFault` de la excepción, reinicia y vuelve a pedir `G-9999`. Debes ver: el `faultcode` pasa a `SOAP-ENV:Server` (el texto se conserva, pero ahora el cliente lo interpreta como un fallo del servidor). Devuélvela.

**Si no ves eso:** el fault sale `Server` con tu excepción anotada → no reiniciaste el servidor tras agregar la anotación. Si no ves tu mensaje, la excepción no pasa el texto a `super(...)`.

### Tema 5: Pruebas automáticas con `MockWebServiceClient` · Intermedio · 25 min

#### Explicación

Las pruebas automáticas envían los mismos sobres sin servidor real ni puertos: `MockWebServiceClient` los entrega directo al endpoint dentro de la misma JVM.

**Para qué sirve:** si alguien cambia el contrato o la conversión, la prueba falla en segundos y no el cliente corporativo en producción.

**Cómo se hace:** `@SpringBootTest` arranca el contexto, `MockWebServiceClient.createClient(contexto)` crea el cliente simulado, y `sendRequest(withPayload(...)).andExpect(...)` envía y comprueba la respuesta XML o el fault.

**Por qué funciona:** la comparación se hace sobre el XML (no sobre texto), así que da igual el orden de los atributos o los espacios; lo que importa es el contenido.

#### Ejemplos

```animacion
sb18-soap-testing
```

**Ejemplo 1 · Tres pruebas**

`reparto-api/src/test/java/co/reparto/api/GuiaEndpointTests.java`

```java
package co.reparto.api;

import static org.springframework.ws.test.server.RequestCreators.withPayload;
import static org.springframework.ws.test.server.ResponseMatchers.clientOrSenderFault;
import static org.springframework.ws.test.server.ResponseMatchers.payload;

import javax.xml.transform.Source;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.ws.test.server.MockWebServiceClient;
import org.springframework.xml.transform.StringSource;

@SpringBootTest
class GuiaEndpointTests {

	@Autowired
	ApplicationContext contexto;

	MockWebServiceClient cliente;

	@BeforeEach
	void preparar() {
		cliente = MockWebServiceClient.createClient(contexto);
	}

	private Source consulta(String numero) {
		return new StringSource("<g:ConsultarGuiaRequest xmlns:g=\"" + GuiasNs.NAMESPACE + "\"><g:numero>"
				+ numero + "</g:numero></g:ConsultarGuiaRequest>");
	}

	@Test
	void devuelveLaGuia() {
		Source esperada = new StringSource("<g:ConsultarGuiaResponse xmlns:g=\"" + GuiasNs.NAMESPACE + "\">"
				+ "<g:numero>G-1001</g:numero><g:estado>EN_RUTA</g:estado>"
				+ "<g:destino>Calle 72 # 10-34, Bogotá</g:destino></g:ConsultarGuiaResponse>");
		cliente.sendRequest(withPayload(consulta("G-1001"))).andExpect(payload(esperada));
	}

	@Test
	void escapaElAmpersandDelDestino() {
		Source esperada = new StringSource("<g:ConsultarGuiaResponse xmlns:g=\"" + GuiasNs.NAMESPACE + "\">"
				+ "<g:numero>G-1002</g:numero><g:estado>ENTREGADA</g:estado>"
				+ "<g:destino>Carrera 15 # 85-20 &amp; Local 3, Bogotá</g:destino></g:ConsultarGuiaResponse>");
		cliente.sendRequest(withPayload(consulta("G-1002"))).andExpect(payload(esperada));
	}

	@Test
	void guiaInexistenteEsFaultDelCliente() {
		cliente.sendRequest(withPayload(consulta("G-9999"))).andExpect(clientOrSenderFault("La guía G-9999 no existe"));
	}
}
```

**Ejemplo 2 · Correrlas**

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
./gradlew -q test > ../test.log 2>&1 && echo "las pruebas pasan"
grep -o 'tests="[0-9]*" skipped="[0-9]*" failures="[0-9]*"' build/test-results/test/TEST-co.reparto.api.GuiaEndpointTests.xml
```

```salida
las pruebas pasan
tests="3" skipped="0" failures="0"
```

**Ejemplo 3 · Una prueba que falla de verdad**

Se cambia el estado esperado, se corre y se deja todo como estaba:

```bash
sed -i 's/<g:estado>EN_RUTA</<g:estado>PERDIDA</' src/test/java/co/reparto/api/GuiaEndpointTests.java
./gradlew -q test > ../test.log 2>&1 || echo "la prueba falla"
grep -m1 -o "[0-9] tests completed, [0-9] failed" ../test.log
sed -i 's/<g:estado>PERDIDA</<g:estado>EN_RUTA</' src/test/java/co/reparto/api/GuiaEndpointTests.java
./gradlew -q test > ../test.log 2>&1 && echo "las pruebas pasan otra vez"
```

```salida
la prueba falla
4 tests completed, 1 failed
las pruebas pasan otra vez
```

#### Comprueba que funciona

1. Crea la clase y corre `./gradlew test`. Debes ver: `BUILD SUCCESSFUL`.
2. Mira el reporte. Debes ver: `tests="3"` y `failures="0"`.
3. Rompe y comprueba: cambia `EN_RUTA` por otro estado en la respuesta esperada. Debes ver: `1 failed`.

**Si no ves eso:** `package org.springframework.ws.test.server does not exist` → falta `spring-boot-starter-webservices-test` (tema 1). Una prueba falla por espacios o saltos de línea → compara con `payload(...)` (XML), no con texto.

### Tema 6: Los dos errores clásicos: hijos sin espacio de nombres y namespace distinto · Avanzado · 20 min

#### Explicación

SOAP es estricto con los espacios de nombres, y casi todos los errores de principiante vienen de ahí. Hay dos, ambos silenciosos o confusos.

**Para qué sirve conocerlos:** el síntoma no apunta a la causa. En el primero, el servidor responde un error genérico sin mencionar nunca el espacio de nombres; en el segundo, ni siquiera responde un fault, sino un `404`.

**Cómo se hace:** se provoca cada uno a propósito y se mira el síntoma. (1) Sin `package-info.java`, JAXB busca `numero` **sin** espacio de nombres, pero el cliente lo manda con él: el campo llega vacío y el servicio se cae con un error interno. (2) Si el cliente escribe el espacio de nombres del elemento raíz distinto al del contrato (`.../guia` en vez de `.../guias`), ningún `@PayloadRoot` coincide.

**Por qué funciona la defensa:** el contrato (`guias.xsd`) y el WSDL generado son la referencia: el cliente genera su código desde ahí. Y `GuiasNs.NAMESPACE` mantiene una sola copia del texto en tu código.

#### Ejemplos

```animacion
sb18-soap-error-ns
```

**Ejemplo 1 · Sin `package-info.java`: el campo llega vacío**

Se mueve el archivo fuera del proyecto, se reinicia y se pide una guía que **sí** existe:

```bash
mv src/main/java/co/reparto/api/package-info.java ../package-info.java.guardado
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "Started RepartoApi\|APPLICATION FAILED\|Application run failed" ../app.log; do sleep 2; done; echo "arrancó"
curl -s -w '\nHTTP %{http_code}\n' -H 'Content-Type: text/xml; charset=utf-8' -d @sobres/consulta.xml localhost:8080/ws | grep -o '<faultcode>[^<]*</faultcode>\|HTTP [0-9]*'
```

```salida
arrancó
<faultcode>SOAP-ENV:Server</faultcode>
HTTP 500
```

La guía G-1002 existe, pero el servicio responde `Server` y HTTP 500: `numero` llegó vacío. Se devuelve el archivo y se comprueba:

```bash
pkill -f '[R]epartoApiApplication'; sleep 2
mv ../package-info.java.guardado src/main/java/co/reparto/api/package-info.java
nohup ./gradlew -q bootRun > ../app.log 2>&1 &
until grep -q "Started RepartoApi\|APPLICATION FAILED\|Application run failed" ../app.log; do sleep 2; done; echo "arrancó otra vez"
curl -s -w '\nHTTP %{http_code}\n' -H 'Content-Type: text/xml; charset=utf-8' -d @sobres/consulta.xml localhost:8080/ws | grep -o 'HTTP [0-9]*'
```

```salida
arrancó otra vez
HTTP 200
```

**Ejemplo 2 · Espacio de nombres distinto**

`reparto-api/sobres/otro-namespace.xml`

```xml
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:g="http://reparto.co/guia">
  <soapenv:Body>
    <g:ConsultarGuiaRequest><g:numero>G-1002</g:numero></g:ConsultarGuiaRequest>
  </soapenv:Body>
</soapenv:Envelope>
```

```bash
curl -s -o /dev/null -w 'HTTP %{http_code}\n' -H 'Content-Type: text/xml; charset=utf-8' -d @sobres/otro-namespace.xml localhost:8080/ws
pkill -f '[R]epartoApiApplication'; sleep 2; echo "servidor detenido"
```

```salida
HTTP 404
servidor detenido
```

Una sola letra de diferencia (`guia` en vez de `guias`) y la respuesta es un `404` sin ningún mensaje: ningún endpoint se declaró para ese elemento.

#### Comprueba que funciona

1. Sin `package-info.java`, pide una guía existente. Debes ver: `<faultcode>SOAP-ENV:Server</faultcode>` y `HTTP 500`.
2. Con el archivo de vuelta, repite. Debes ver: `HTTP 200`.
3. Rompe y comprueba: envía `otro-namespace.xml`. Debes ver: `HTTP 404`.

**Si no ves eso:** el primer caso da `200` sin `package-info.java` → el servidor sigue corriendo la versión anterior; detén y arranca otra vez. Para ver la causa real de un `Server` fault, mira `../app.log`: Spring-WS registra la excepción completa. Cuando algo «no responde» en SOAP, compara letra por letra el espacio de nombres del sobre con el del `.xsd`.

**Para ir más allá:** [Documentación de Spring Web Services](https://docs.spring.io/spring-ws/docs/current/reference/html/) · [Especificación SOAP 1.1 (faults)](https://www.w3.org/TR/2000/NOTE-SOAP-20000508/#_Toc478383507)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sb19-soap
pregunta: Un servicio SOAP define su contrato (operaciones y tipos) en un documento...
texto: WSDL
pista: Web Services Description Language.
paso: SOAP es un protocolo basado en XML.
paso: Su contrato formal se describe en un WSDL.
```

```practica
id: sb19-cuando-soap
pregunta: Hoy, ¿cuándo te toparás con SOAP?
opciones:
- En APIs nuevas y modernas
- [x] Al integrarte con sistemas antiguos o empresariales (bancos, gobierno) que aún lo usan
- En aplicaciones móviles nuevas
- En GraphQL
pista: Es tecnología heredada, pero vigente en ciertos sectores.
paso: Las APIs nuevas usan REST o GraphQL.
paso: SOAP persiste en sistemas legados empresariales que hay que integrar.
```
