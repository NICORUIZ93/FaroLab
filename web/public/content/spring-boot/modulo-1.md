# Módulo 1: Inversión de control (IoC) y beans

**Objetivo:** entender qué hace el contenedor de Spring, declarar beans con `@Component`, `@Service`, `@Configuration` y `@Bean`, recibirlos por el constructor, elegir entre dos con `@Primary` y `@Qualifier`, y configurar `reparto-api` con `application.yml` y perfiles.

**Punto de partida:** si vienes del capítulo 0, sigue con tu proyecto. Si empiezas aquí, descarga [`reparto-api-cap0.zip`](/starters/reparto-api-cap0.zip) (el proyecto tal como queda al final del capítulo 0, compilado y comprobado), descomprímelo con `unzip reparto-api-cap0.zip -d ~` y entra con `cd ~/reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1).

**Para practicar:** sigue en el proyecto `~/reparto-api` del capítulo 0. En cada ejemplo, escribe o reemplaza los archivos que aparecen con su ruta completa y ejecuta los comandos desde esa carpeta. Para que un cambio se vea, detén la aplicación (`Ctrl+C`) y vuelve a arrancarla.

**Vienes de:** [Módulo 0: Spring Boot desde cero](/curso/spring-boot/0).

**Sigues con:** [Módulo 2: Spring Web MVC](/curso/spring-boot/2).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

En el capítulo 0, `PedidoController` devolvía una lista escrita a mano. Ahora el trabajo se reparte entre varias piezas que Spring crea y conecta: un servicio que guarda los pedidos, dos notificadores (correo y SMS), un reloj y unos pedidos de ejemplo que solo existen en el perfil `dev`. Lo nuevo está resaltado.

```mermaid
flowchart LR
    ctrl["PedidoController"] --> serv["PedidoService<br/>@Service"]
    serv --> notif(["Notificador"])
    notif -.-> correo["NotificadorCorreo<br/>@Primary"]
    notif -.-> sms["NotificadorSms"]
    serv --> reloj["Clock<br/>@Bean en RelojConfig"]
    ejemplos["PedidosDeEjemplo<br/>@Profile dev"] --> serv
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class serv,notif,correo,sms,reloj,ejemplos nuevo
```

#### Ejemplos

```animacion
sb01-donde-estamos
```

**Ejemplo 1 · A dónde vas a llegar**

Así arranca `reparto-api` al final del capítulo, con el perfil `dev`. No escribas nada todavía.

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:59:49.637-05:00  INFO 31780 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T22:59:50.655-05:00  INFO 31780 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:59:50.660-05:00  INFO 31780 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.325 seconds (process running for 1.571)
2026-12-08T22:59:50.664-05:00  INFO 31780 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T22:59:50.664-05:00  INFO 31780 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2

$ curl -s localhost:8080/pedidos
["Pedido 1: Ana Gómez (22:59)","Pedido 2: Luis Peña (22:59)"]
```

El perfil `dev` está activo, los pedidos de ejemplo se crearon al arrancar y cada uno disparó un aviso por SMS con el remitente de pruebas `00000`.

#### Comprueba que funciona

1. Antes de cambiar nada, arranca el proyecto del capítulo 0 con `./gradlew bootRun` desde `~/reparto-api`. Debes ver: `Tomcat started on port 8080` y `Started RepartoApiApplication`.
2. En otra terminal, ejecuta `curl -s localhost:8080/pedidos`. Debes ver: `["Pedido 1: Ana Gómez","Pedido 2: Luis Peña"]`, la lista escrita a mano del capítulo 0.
3. Detén la aplicación con `Ctrl+C`. Al final del capítulo, ejecuta `./gradlew bootRun --args='--spring.profiles.active=dev'`. Debes ver: `The following 1 profile is active: "dev"` y `SMS desde 00000 para Ana Gómez: recibimos tu pedido 1`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sale «Port 8080 was already in use» → quedó otra copia corriendo; detenla con `Ctrl+C` (capítulo 0, tema 8). Responde `404` en `/pedidos` → falta `PedidoController` del capítulo 0 en la carpeta `pedido`; créalo y vuelve a arrancar.

### Tema 2: El contenedor de Spring (ApplicationContext) · Fundamentos · 15 min

#### Explicación

**Qué es:** en un restaurante, el cocinero no va al mercado: el administrador le deja los ingredientes listos en la cocina. El **contenedor de Spring** (el `ApplicationContext`) es ese administrador: crea los objetos de tu aplicación, los guarda y se los entrega a quien los necesite. Cada objeto que maneja se llama **bean**. Que sea Spring y no tu código quien los crea se llama **inversión de control** (IoC).

**Para qué sirve:** en `reparto-api` nunca escribiste `new PedidoController()`, y aun así responde. El contenedor lo creó al arrancar y Tomcat le pasa las peticiones.

**Cómo se hace:** guardas el contenedor que devuelve `SpringApplication.run`, le preguntas cuántos beans tiene y si existe uno, y luego le pides uno con `getBean`.

#### Ejemplos

```animacion
sb01-contexto
```

**Ejemplo 1 · Preguntarle al contenedor qué tiene**

`SpringApplication.run` devuelve el contenedor. Cambia la clase principal para guardarlo e imprimir dos datos.

`src/main/java/co/reparto/api/RepartoApiApplication.java`

```java
package co.reparto.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;

// Activa el escaneo de beans en este paquete y sus subpaquetes
@SpringBootApplication
public class RepartoApiApplication {

	public static void main(String[] args) {
		// Captura el contenedor inicializado para inspeccionar los beans registrados
		ConfigurableApplicationContext contexto = SpringApplication.run(RepartoApiApplication.class, args);
		IO.println("Beans en el contenedor: " + contexto.getBeanDefinitionCount());
		// Por convención, el bean usa el nombre de la clase en minúscula inicial
		IO.println("¿Hay un pedidoController? " + contexto.containsBean("pedidoController"));
		IO.println("¿Hay un clienteController? " + contexto.containsBean("clienteController"));
	}

}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:55:08.936-05:00  INFO 16662 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:55:11.461-05:00  INFO 16662 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:55:11.477-05:00  INFO 16662 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 3.3 seconds (process running for 4.073)
Beans en el contenedor: 150
¿Hay un pedidoController? true
¿Hay un clienteController? false
```

Hay 150 beans: unos pocos son tuyos y el resto los agregó Spring Boot (Tomcat, Jackson, el manejo de errores). El nombre de un bean es el de su clase con la primera letra en minúscula: `pedidoController`. No hay un `clienteController` porque nadie escribió esa clase.

**Ejemplo 2 · Pedirle un bean con getBean**

`getBean` entrega el objeto que el contenedor ya creó. Si lo pides dos veces, ¿es el mismo?

`src/main/java/co/reparto/api/RepartoApiApplication.java`

```java
package co.reparto.api;

import co.reparto.api.pedido.PedidoController;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;

// Habilita autoconfiguración y registro automático de beans del proyecto
@SpringBootApplication
public class RepartoApiApplication {

	public static void main(String[] args) {
		ConfigurableApplicationContext contexto = SpringApplication.run(RepartoApiApplication.class, args);
		IO.println("Beans en el contenedor: " + contexto.getBeanDefinitionCount());
		IO.println("¿Hay un pedidoController? " + contexto.containsBean("pedidoController"));
		IO.println("¿Hay un clienteController? " + contexto.containsBean("clienteController"));

		// Solicita la instancia gestionada por el contenedor en vez de usar new
		PedidoController controlador = contexto.getBean(PedidoController.class);
		IO.println("El controlador responde: " + controlador.listar());
		// Verifica el ámbito singleton por defecto: siempre devuelve el mismo objeto
		IO.println("¿Es el mismo objeto? " + (controlador == contexto.getBean(PedidoController.class)));
	}

}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:55:28.298-05:00  INFO 17693 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:55:30.720-05:00  INFO 17693 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:55:30.730-05:00  INFO 17693 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 3.442 seconds (process running for 5.071)
Beans en el contenedor: 150
¿Hay un pedidoController? true
¿Hay un clienteController? false
El controlador responde: [Pedido 1: Ana Gómez, Pedido 2: Luis Peña]
¿Es el mismo objeto? true
```

`true`: el contenedor crea un solo objeto de cada bean y entrega siempre ese. A esto se le llama **singleton**, y es lo normal en Spring.

#### Comprueba que funciona

1. Agrega las líneas de `getBean` del Ejemplo 2 y vuelve a arrancar. Debes ver: `El controlador responde: [Pedido 1: Ana Gómez, Pedido 2: Luis Peña]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El contenedor de Spring (ApplicationContext)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sale `¿Hay un pedidoController? false` → escribiste el nombre con mayúscula inicial (`PedidoController`); el nombre del bean empieza en minúscula. No compila en `IO.println` → tu JDK no es el 25; revisa el capítulo 0, tema 2.

### Tema 3: @Component y @Service · Fundamentos · 15 min

#### Explicación

**Qué es:** es la escarapela que dice «yo trabajo aquí». **`@Component`** marca una clase para que Spring la encuentre al arrancar y cree un bean con ella. **`@Service`** es lo mismo, pero dice además que la clase tiene la lógica del negocio. `@RestController` también es una de estas marcas.

**Para qué sirve:** `reparto-api` necesita piezas que no son controladores: quien guarda los pedidos (`PedidoService`) y quien avisa al cliente (`NotificadorCorreo`). Con la anotación, Spring las crea; sin ella, la clase existe pero el contenedor no la conoce.

**Cómo se hace:** escribes la clase con su anotación en un paquete debajo de `co.reparto.api` y, al arrancar, compruebas que el contenedor la tiene y la usas.

#### Ejemplos

```animacion
sb01-component
```

**Ejemplo 1 · Un notificador con @Component**

Crea el paquete `notificacion` con `NotificadorCorreo`. Por ahora, «mandar un correo» es escribir una línea en el **log** (el registro de la aplicación) con `Logger`, que Spring Boot ya trae. La clase principal le pide el bean y lo usa.

`src/main/java/co/reparto/api/notificacion/NotificadorCorreo.java`

```java
package co.reparto.api.notificacion;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

// Registra la clase como bean genérico para que Spring la gestione
@Component
public class NotificadorCorreo {

    // Usa SLF4J en lugar de System.out para mantener nivel, marca de tiempo y formato
    private static final Logger log = LoggerFactory.getLogger(NotificadorCorreo.class);

    public void avisar(String cliente, String mensaje) {
        log.info("Correo para {}: {}", cliente, mensaje);
    }
}
```

`src/main/java/co/reparto/api/RepartoApiApplication.java`

```java
package co.reparto.api;

import co.reparto.api.notificacion.NotificadorCorreo;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;

// Arranca el contexto para comprobar que detectó el nuevo componente
@SpringBootApplication
public class RepartoApiApplication {

	public static void main(String[] args) {
		ConfigurableApplicationContext contexto = SpringApplication.run(RepartoApiApplication.class, args);
		IO.println("¿Hay un notificadorCorreo? " + contexto.containsBean("notificadorCorreo"));

		// Recupera el bean ya construido por Spring sin instanciarlo manualmente
		NotificadorCorreo notificador = contexto.getBean(NotificadorCorreo.class);
		notificador.avisar("Ana Gómez", "tu pedido va en camino");
	}

}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:55:51.728-05:00  INFO 18428 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:55:54.368-05:00  INFO 18428 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:55:54.382-05:00  INFO 18428 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 3.64 seconds (process running for 4.752)
¿Hay un notificadorCorreo? true
2026-12-08T22:55:54.398-05:00  INFO 18428 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorCorreo   : Correo para Ana Gómez: tu pedido va en camino
```

La línea del log dice la hora, el nivel (`INFO`), la clase abreviada (`c.r.api.notificacion.NotificadorCorreo`) y el mensaje. Los `{}` se reemplazan por los valores, en orden.

**Ejemplo 2 · El servicio de pedidos con @Service**

`PedidoService` guarda los pedidos en una lista. `CopyOnWriteArrayList` es una lista que soporta varias peticiones a la vez sin dañarse.

`src/main/java/co/reparto/api/pedido/PedidoService.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.stereotype.Service;

// Marca el componente como capa de lógica de negocio dentro del contenedor
@Service
public class PedidoService {

    // Estructura segura ante peticiones HTTP concurrentes sin bloqueo explícito
    private final List<String> pedidos = new CopyOnWriteArrayList<>();

    public String crear(String cliente) {
        String pedido = "Pedido " + (pedidos.size() + 1) + ": " + cliente;
        pedidos.add(pedido);
        return pedido;
    }

    public List<String> listar() {
        // Copia inmutable para impedir modificaciones externas al estado del servicio
        return List.copyOf(pedidos);
    }
}
```

`src/main/java/co/reparto/api/RepartoApiApplication.java`

```java
package co.reparto.api;

import co.reparto.api.pedido.PedidoService;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;

// Inicializa el contenedor para validar el registro de PedidoService
@SpringBootApplication
public class RepartoApiApplication {

	public static void main(String[] args) {
		ConfigurableApplicationContext contexto = SpringApplication.run(RepartoApiApplication.class, args);
		IO.println("¿Hay un pedidoService? " + contexto.containsBean("pedidoService"));

		// Usa el singleton del contenedor para mantener un único estado compartido
		PedidoService servicio = contexto.getBean(PedidoService.class);
		servicio.crear("Ana Gómez");
		servicio.crear("Luis Peña");
		IO.println("Pedidos: " + servicio.listar());
	}

}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:56:19.502-05:00  INFO 20321 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:56:21.565-05:00  INFO 20321 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:56:21.579-05:00  INFO 20321 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 2.783 seconds (process running for 3.416)
¿Hay un pedidoService? true
Pedidos: [Pedido 1: Ana Gómez, Pedido 2: Luis Peña]
```

Spring creó `pedidoService` por su `@Service`, igual que con `@Component`. `listar` devuelve una copia (`List.copyOf`) para que nadie pueda cambiar la lista desde afuera.

#### Comprueba que funciona

1. Guarda `NotificadorCorreo.java` en la carpeta `notificacion`, cambia la clase principal como en el Ejemplo 1 y arranca. Debes ver: `¿Hay un notificadorCorreo? true` y `Correo para Ana Gómez: tu pedido va en camino`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@Component y @Service», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** dice `false` aunque la anotación está → la clase quedó en un paquete fuera de `co.reparto.api` (revisa la línea `package`). No aparece la línea del correo → falta el `import org.springframework.stereotype.Component`, o no guardaste el archivo.

### Tema 4: Inyección de dependencias por constructor · Fundamentos · 20 min

#### Explicación

**Qué es:** el mesero no cocina; el administrador le asigna un cocinero al empezar el turno. **Inyección de dependencias** (dependency injection) es eso: una clase pide en su constructor lo que necesita y Spring se lo pasa al crearla. Lo que pide se llama **dependencia**.

**Para qué sirve:** `PedidoController` necesita a `PedidoService`, y `PedidoService` necesita al notificador. Si cada uno hiciera `new`, habría dos listas de pedidos distintas y no podrías cambiar el notificador sin tocar el servicio. Con la inyección, todos comparten el mismo bean.

**Cómo se hace:** declaras la dependencia como campo `final`, la recibes en el constructor y quitas el código de la clase principal: Spring arma la cadena solo.

#### Ejemplos

```animacion
sb01-inyeccion
```

**Ejemplo 1 · El controlador recibe el servicio**

La clase principal vuelve a ser la del capítulo 0. `PedidoService` pide un `NotificadorCorreo` y `PedidoController` pide un `PedidoService`; ninguno usa `new`.

`src/main/java/co/reparto/api/RepartoApiApplication.java`

```java
package co.reparto.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

// Clase principal limpia: Spring resuelve toda la cadena de dependencias
@SpringBootApplication
public class RepartoApiApplication {

	public static void main(String[] args) {
		// Inicia el servidor embebido y deja las rutas activas esperando peticiones
		SpringApplication.run(RepartoApiApplication.class, args);
	}

}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java`

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.NotificadorCorreo;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    private final List<String> pedidos = new CopyOnWriteArrayList<>();
    // Dependencia final para garantizar su presencia e inmutabilidad desde el inicio
    private final NotificadorCorreo notificador;

    // Spring inyecta el bean automáticamente al existir un único constructor
    public PedidoService(NotificadorCorreo notificador) {
        this.notificador = notificador;
    }

    public String crear(String cliente) {
        String pedido = "Pedido " + (pedidos.size() + 1) + ": " + cliente;
        pedidos.add(pedido);
        notificador.avisar(cliente, "recibimos tu pedido " + pedidos.size());
        return pedido;
    }

    public List<String> listar() {
        // Evita exponer la lista interna mutable hacia los controladores
        return List.copyOf(pedidos);
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoController.java`

```java
package co.reparto.api.pedido;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PedidoController {

    // Referencia inmutable al servicio compartido por toda la aplicación
    private final PedidoService servicio;

    // Recibe el bean existente en lugar de instanciar una copia aislada con new
    public PedidoController(PedidoService servicio) {
        this.servicio = servicio;
    }

    @GetMapping("/pedidos")
    public List<String> listar() {
        return servicio.listar();
    }
}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:56:50.181-05:00  INFO 22748 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:56:51.660-05:00  INFO 22748 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:56:51.668-05:00  INFO 22748 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.963 seconds (process running for 2.302)

$ curl -s localhost:8080/pedidos
[]
```

La respuesta es `[]`: el controlador ya no tiene una lista escrita a mano, le pregunta al servicio, y el servicio todavía no tiene pedidos.

**Ejemplo 2 · Pedidos de ejemplo al arrancar**

Un **`CommandLineRunner`** es un bean cuyo método `run` Spring ejecuta justo después de arrancar. `PedidosDeEjemplo` recibe el mismo servicio y crea dos pedidos.

`src/main/java/co/reparto/api/pedido/PedidosDeEjemplo.java`

```java
package co.reparto.api.pedido;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

// CommandLineRunner ejecuta su lógica una sola vez apenas termina de arrancar Spring
@Component
public class PedidosDeEjemplo implements CommandLineRunner {

    private final PedidoService servicio;

    // Comparte exactamente el mismo PedidoService que usa el controlador
    public PedidosDeEjemplo(PedidoService servicio) {
        this.servicio = servicio;
    }

    @Override
    public void run(String... args) {
        servicio.crear("Ana Gómez");
        servicio.crear("Luis Peña");
    }
}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:57:04.550-05:00  INFO 23847 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:57:06.188-05:00  INFO 23847 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:57:06.194-05:00  INFO 23847 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 2.295 seconds (process running for 2.93)
2026-12-08T22:57:06.199-05:00  INFO 23847 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorCorreo   : Correo para Ana Gómez: recibimos tu pedido 1
2026-12-08T22:57:06.199-05:00  INFO 23847 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorCorreo   : Correo para Luis Peña: recibimos tu pedido 2

$ curl -s localhost:8080/pedidos
["Pedido 1: Ana Gómez","Pedido 2: Luis Peña"]
```

**Nombres que aparecen aquí por primera vez:**

- `@Override`: avisa al compilador que este método reemplaza uno heredado; si no coincide, da error.

El controlador muestra los pedidos que creó `PedidosDeEjemplo`: los dos recibieron el mismo `PedidoService`. Cada `crear` disparó el aviso del notificador que Spring le inyectó al servicio.

#### Comprueba que funciona

1. Deja la clase principal como en el capítulo 0, guarda `PedidoService` y `PedidoController` con sus constructores y arranca. En otra terminal, ejecuta `curl -s localhost:8080/pedidos`. Debes ver: `[]`.
2. Repite `curl -s localhost:8080/pedidos`. Debes ver: `["Pedido 1: Ana Gómez","Pedido 2: Luis Peña"]`: el controlador y el runner comparten el mismo servicio.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Inyección de dependencias por constructor», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sigue saliendo la lista vieja → no reiniciaste o el controlador aún tiene `List.of(...)` escrito a mano; cámbialo por `servicio.listar()`. Sale `[]` después del Ejemplo 2 → `PedidosDeEjemplo` no tiene `@Component`; agrégalo y reinicia.

### Tema 5: @Configuration y @Bean · Aplicación · 15 min

#### Explicación

**Qué es:** a veces la pieza viene de una fábrica externa y no le puedes poner tu escarapela. Una clase con **`@Configuration`** tiene métodos con **`@Bean`**: cada método crea un objeto con `new` (o con una fábrica) y Spring guarda lo que devuelve como bean. El nombre del bean es el del método.

**Para qué sirve:** `PedidoService` necesita la hora para marcar cada pedido. `Clock` es una clase de Java: no puedes abrirla para ponerle `@Component`. Con un `@Bean`, decides en un solo lugar qué reloj usa toda la aplicación (la zona de Bogotá, o uno fijo para probar).

**Cómo se hace:** escribes `RelojConfig` con un método `@Bean`, pides un `Clock` en el constructor del servicio y lo usas.

#### Ejemplos

```animacion
sb01-bean
```

**Ejemplo 1 · Un reloj con la zona de Bogotá**

`RelojConfig` va en el paquete `config`. `PedidoService` recibe el `Clock` y anota la hora de cada pedido.

`src/main/java/co/reparto/api/config/RelojConfig.java`

```java
package co.reparto.api.config;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

// Agrupa fábricas @Bean para registrar clases externas que no podemos anotar
@Configuration
public class RelojConfig {

    // Centraliza el Clock como bean para poder sustituirlo en pruebas sin tocar servicios
    @Bean
    public Clock reloj() {
        // Fija la zona del negocio sin depender de la zona horaria del servidor
        return Clock.system(ZoneId.of("America/Bogota"));
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java`

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.NotificadorCorreo;
import java.time.Clock;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    // Formateador inmutable compartido para no recrearlo en cada creación de pedido
    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    private final List<String> pedidos = new CopyOnWriteArrayList<>();
    private final NotificadorCorreo notificador;
    private final Clock reloj;

    // Inyecta Clock para desacoplar la lógica de la hora real del sistema
    public PedidoService(NotificadorCorreo notificador, Clock reloj) {
        this.notificador = notificador;
        this.reloj = reloj;
    }

    public String crear(String cliente) {
        String hora = LocalTime.now(reloj).format(HORA);
        String pedido = "Pedido " + (pedidos.size() + 1) + ": " + cliente + " (" + hora + ")";
        pedidos.add(pedido);
        notificador.avisar(cliente, "recibimos tu pedido " + pedidos.size());
        return pedido;
    }

    public List<String> listar() {
        // Copia defensiva para mantener el encapsulamiento de la colección
        return List.copyOf(pedidos);
    }
}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:57:24.596-05:00  INFO 25369 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:57:26.129-05:00  INFO 25369 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:57:26.138-05:00  INFO 25369 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.977 seconds (process running for 2.342)
2026-12-08T22:57:26.145-05:00  INFO 25369 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorCorreo   : Correo para Ana Gómez: recibimos tu pedido 1
2026-12-08T22:57:26.146-05:00  INFO 25369 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorCorreo   : Correo para Luis Peña: recibimos tu pedido 2

$ curl -s localhost:8080/pedidos
["Pedido 1: Ana Gómez (22:57)","Pedido 2: Luis Peña (22:57)"]
```

Spring vio que el constructor de `PedidoService` pide un `Clock`, buscó un bean de ese tipo y le pasó el que devuelve `reloj()`. `DateTimeFormatter.ofPattern("HH:mm")` escribe la hora con dos cifras.

**Ejemplo 2 · Cambiar el reloj en un solo lugar**

Solo cambia `RelojConfig`: un reloj fijo que siempre marca las 12:30 de la tarde en Bogotá (17:30 en hora universal, `Z`).

`src/main/java/co/reparto/api/config/RelojConfig.java`

```java
package co.reparto.api.config;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

// Permite reemplazar el comportamiento del reloj en un único punto de configuración
@Configuration
public class RelojConfig {

    @Bean
    public Clock reloj() {
        // Reloj determinístico útil para reproducir pruebas que dependen de la hora
        return Clock.fixed(Instant.parse("2026-12-08T17:30:00Z"), ZoneId.of("America/Bogota"));
    }
}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:57:32.982-05:00  INFO 26252 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:57:34.130-05:00  INFO 26252 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:57:34.135-05:00  INFO 26252 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.498 seconds (process running for 1.804)
2026-12-08T22:57:34.139-05:00  INFO 26252 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorCorreo   : Correo para Ana Gómez: recibimos tu pedido 1
2026-12-08T22:57:34.140-05:00  INFO 26252 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorCorreo   : Correo para Luis Peña: recibimos tu pedido 2

$ curl -s localhost:8080/pedidos
["Pedido 1: Ana Gómez (12:30)","Pedido 2: Luis Peña (12:30)"]
```

`PedidoService` no cambió y ahora todos los pedidos dicen `12:30`. Un reloj fijo sirve para pruebas que dependen de la hora. Antes de seguir, deja `RelojConfig` como en el ejemplo 1.

#### Comprueba que funciona

1. Guarda `RelojConfig.java` en la carpeta `config` y el nuevo `PedidoService`. Arranca y ejecuta `curl -s localhost:8080/pedidos`. Debes ver: los pedidos con la hora de Bogotá entre paréntesis, como `"Pedido 1: Ana Gómez (22:57)"` pero con la hora de tu reloj.
2. Cambia `reloj()` por el `Clock.fixed` del Ejemplo 2, reinicia y repite el `curl`. Debes ver: `["Pedido 1: Ana Gómez (12:30)","Pedido 2: Luis Peña (12:30)"]`.
3. Deja `RelojConfig` como en el Ejemplo 1 y reinicia. Debes ver: otra vez tu hora actual en los pedidos.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@Configuration y @Bean», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la aplicación no arranca porque no hay un bean de tipo `Clock` → falta `@Configuration` o `@Bean` en `RelojConfig`; agrégalos. Sigue diciendo `12:30` → no guardaste `RelojConfig` o no reiniciaste.

### Tema 6: @Primary y @Qualifier · Aplicación · 20 min

#### Explicación

**Qué es:** si pides «un domiciliario» y hay dos disponibles, alguien tiene que decidir. Cuando dos beans cumplen el mismo tipo, Spring no adivina: falla. **`@Primary`** marca el bean que se usa por defecto. **`@Qualifier("nombre")`** pide uno en particular por su nombre.

**Para qué sirve:** `reparto-api` puede avisar por correo o por SMS. El servicio pide un `Notificador` (una **interfaz**: un contrato con el método `avisar`) y hay dos clases que lo cumplen. Con estas anotaciones decides cuál recibe, sin tocar las clases.

**Cómo se hace:** creas la interfaz y las dos clases, ves el error real, marcas el correo con `@Primary` y después pides el SMS con `@Qualifier`.

#### Ejemplos

```animacion
sb01-primary-qualifier
```

**Ejemplo 1 · Dos notificadores: Spring no sabe cuál usar**

Crea la interfaz `Notificador` y el `NotificadorSms`. `NotificadorCorreo` ahora dice `implements Notificador`, y en `PedidoService` cambia el tipo: el campo y el parámetro del constructor pasan de `NotificadorCorreo` a `Notificador` (y el `import`).

`src/main/java/co/reparto/api/notificacion/Notificador.java`

```java
package co.reparto.api.notificacion;

// Contrato común para desacoplar a PedidoService del canal de notificación concreto
public interface Notificador {

    // Permite intercambiar implementaciones sin modificar el código cliente
    void avisar(String cliente, String mensaje);
}
```

`src/main/java/co/reparto/api/notificacion/NotificadorCorreo.java` <!-- c1-dos -->

```java
package co.reparto.api.notificacion;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

// Primer candidato de tipo Notificador registrado en el contenedor
@Component
public class NotificadorCorreo implements Notificador {

    // Registro estructurado para conservar trazabilidad de envíos
    private static final Logger log = LoggerFactory.getLogger(NotificadorCorreo.class);

    @Override
    public void avisar(String cliente, String mensaje) {
        log.info("Correo para {}: {}", cliente, mensaje);
    }
}
```

`src/main/java/co/reparto/api/notificacion/NotificadorSms.java`

```java
package co.reparto.api.notificacion;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

// Segundo candidato de tipo Notificador; sin desempate genera ambigüedad al inyectar
@Component
public class NotificadorSms implements Notificador {

    // Logger independiente para distinguir el canal en la consola
    private static final Logger log = LoggerFactory.getLogger(NotificadorSms.class);

    @Override
    public void avisar(String cliente, String mensaje) {
        log.info("SMS para {}: {}", cliente, mensaje);
    }
}
```

`src/main/java/co/reparto/api/pedido/PedidoService.java`

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    private final List<String> pedidos = new CopyOnWriteArrayList<>();
    // Depende de la interfaz para no atarse a un medio de notificación específico
    private final Notificador notificador;
    private final Clock reloj;

    // Sin @Primary ni @Qualifier, Spring rechaza el arranque al encontrar dos beans
    public PedidoService(Notificador notificador, Clock reloj) {
        this.notificador = notificador;
        this.reloj = reloj;
    }

    public String crear(String cliente) {
        String hora = LocalTime.now(reloj).format(HORA);
        String pedido = "Pedido " + (pedidos.size() + 1) + ": " + cliente + " (" + hora + ")";
        pedidos.add(pedido);
        notificador.avisar(cliente, "recibimos tu pedido " + pedidos.size());
        return pedido;
    }

    public List<String> listar() {
        // Protege la lista interna contra alteraciones fuera del servicio
        return List.copyOf(pedidos);
    }
}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:57:49.310-05:00  INFO 27581 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:57:50.417-05:00  WARN 27581 --- [reparto-api] [           main] ConfigServletWebServerApplicationContext : Exception encountered during context initialization - cancelling refresh attempt: org.springframework.beans.factory.UnsatisfiedDependencyException: Error creating bean with name 'pedidoController' defined in file [~/reparto-api/build/classes/java/main/co/reparto/api/pedido/PedidoController.class]: Unsatisfied dependency expressed through constructor parameter 0: Error creating bean with name 'pedidoService' defined in file [~/reparto-api/build/classes/java/main/co/reparto/api/pedido/PedidoService.class]: Unsatisfied dependency expressed through constructor parameter 0: No qualifying bean of type 'co.reparto.api.notificacion.Notificador' available: expected single matching bean but found 2: notificadorCorreo,notificadorSms
2026-12-08T22:57:50.448-05:00 ERROR 27581 --- [reparto-api] [           main] o.s.b.d.LoggingFailureAnalysisReporter   : 
***************************
APPLICATION FAILED TO START
***************************
Description:
Parameter 0 of constructor in co.reparto.api.pedido.PedidoService required a single bean, but 2 were found:
	- notificadorCorreo: defined in file [~/reparto-api/build/classes/java/main/co/reparto/api/notificacion/NotificadorCorreo.class]
	- notificadorSms: defined in file [~/reparto-api/build/classes/java/main/co/reparto/api/notificacion/NotificadorSms.class]
This may be due to missing parameter name information
Action:
Consider marking one of the beans as @Primary, updating the consumer to accept multiple beans, or using @Qualifier to identify the bean that should be consumed
```

«required a single bean, but 2 were found»: el constructor de `PedidoService` pide uno y hay dos. La sección `Action` propone justo las dos soluciones de este tema.

**Ejemplo 2 · @Primary elige el de por defecto**

Solo cambia `NotificadorCorreo`: lleva `@Primary`.

`src/main/java/co/reparto/api/notificacion/NotificadorCorreo.java` <!-- c1-primary -->

```java
package co.reparto.api.notificacion;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

@Component
// Resuelve la ambigüedad eligiendo este bean por defecto cuando piden Notificador
@Primary
public class NotificadorCorreo implements Notificador {

    // Logger con la clase para identificar la fuente del aviso en producción
    private static final Logger log = LoggerFactory.getLogger(NotificadorCorreo.class);

    @Override
    public void avisar(String cliente, String mensaje) {
        log.info("Correo para {}: {}", cliente, mensaje);
    }
}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:58:03.246-05:00  INFO 28826 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:58:04.446-05:00  INFO 28826 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:58:04.453-05:00  INFO 28826 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.586 seconds (process running for 1.961)
2026-12-08T22:58:04.457-05:00  INFO 28826 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorCorreo   : Correo para Ana Gómez: recibimos tu pedido 1
2026-12-08T22:58:04.457-05:00  INFO 28826 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorCorreo   : Correo para Luis Peña: recibimos tu pedido 2

$ curl -s localhost:8080/pedidos
["Pedido 1: Ana Gómez (22:58)","Pedido 2: Luis Peña (22:58)"]
```

La aplicación arranca y los avisos salen por correo. `NotificadorSms` sigue siendo un bean; simplemente no es el que se elige cuando alguien pide «un `Notificador`».

**Ejemplo 3 · @Qualifier pide uno por su nombre**

Solo cambia el constructor de `PedidoService`: el parámetro lleva `@Qualifier("notificadorSms")`.

`src/main/java/co/reparto/api/pedido/PedidoService.java`

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class PedidoService {

    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    // Colección segura para concurrencia al recibir múltiples peticiones HTTP
    private final List<String> pedidos = new CopyOnWriteArrayList<>();
    private final Notificador notificador;
    private final Clock reloj;

    // @Qualifier prevalece sobre @Primary para seleccionar un bean específico por nombre
    public PedidoService(@Qualifier("notificadorSms") Notificador notificador, Clock reloj) {
        this.notificador = notificador;
        this.reloj = reloj;
    }

    public String crear(String cliente) {
        String hora = LocalTime.now(reloj).format(HORA);
        String pedido = "Pedido " + (pedidos.size() + 1) + ": " + cliente + " (" + hora + ")";
        pedidos.add(pedido);
        notificador.avisar(cliente, "recibimos tu pedido " + pedidos.size());
        return pedido;
    }

    public List<String> listar() {
        // Copia inmutable para no exponer la lista interna
        return List.copyOf(pedidos);
    }
}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:58:10.765-05:00  INFO 29406 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:58:11.943-05:00  INFO 29406 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:58:11.949-05:00  INFO 29406 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.535 seconds (process running for 1.866)
2026-12-08T22:58:11.954-05:00  INFO 29406 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS para Ana Gómez: recibimos tu pedido 1
2026-12-08T22:58:11.954-05:00  INFO 29406 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS para Luis Peña: recibimos tu pedido 2

$ curl -s localhost:8080/pedidos
["Pedido 1: Ana Gómez (22:58)","Pedido 2: Luis Peña (22:58)"]
```

`@Qualifier` gana sobre `@Primary`: este servicio pidió el SMS por su nombre. Otra clase que pida un `Notificador` sin calificar seguirá recibiendo el correo.

#### Comprueba que funciona

1. Agrega `@Primary` a `NotificadorCorreo` y arranca. Debes ver: `Correo para Ana Gómez: recibimos tu pedido 1`.
2. Agrega `@Qualifier("notificadorSms")` en el constructor de `PedidoService` y arranca. Debes ver: `SMS para Ana Gómez: recibimos tu pedido 1`, aunque el correo sigue con `@Primary`.
3. **Rompe y comprueba · 2 min:** cambia `@Qualifier("notificadorSms")` por `@Qualifier("notificadorPush")` en `PedidoService.java` y arranca la aplicación; Spring abortará con `APPLICATION FAILED TO START` y `NoSuchBeanDefinitionException` al no existir ese bean en el contexto. Restaura `"notificadorSms"` y vuelve a arrancar.

**Si no ves eso:** con `@Qualifier` sigue saliendo `Correo para` → no guardaste `PedidoService` o el nombre está mal escrito (debe ser `notificadorSms`, con minúscula inicial). No compila `@Primary` → falta `import org.springframework.context.annotation.Primary`.

### Tema 7: application.yml y perfiles (@Profile, spring.profiles.active) · Aplicación · 20 min

#### Explicación

**Qué es:** el mismo restaurante abre con la carta del día o con la carta de prueba para los meseros nuevos. **`application.yml`** es el archivo con la configuración de la aplicación, escrita en **YAML** (claves con sangría de dos espacios). Un **perfil** (profile) es un nombre, como `dev`, que activa archivos (`application-dev.yml`) y beans marcados con **`@Profile("dev")`**.

**Para qué sirve:** el número del remitente de los SMS no debe estar escrito en el código, y los pedidos de ejemplo no deben existir en producción. Con un perfil, el mismo `reparto-api` se comporta distinto en tu computador y en el servidor real.

**Cómo se hace:** cambias `application.properties` por `application.yml`, lees un valor con `@Value`, marcas `PedidosDeEjemplo` con `@Profile("dev")` y arrancas con y sin el perfil.

#### Ejemplos

```animacion
sb01-perfiles
```

**Ejemplo 1 · application.yml y @Value**

Borra `src/main/resources/application.properties` y crea `application.yml`. `@Value("${reparto.sms.remitente}")` le pide a Spring el valor de esa clave.

`src/main/resources/application.yml`

```yaml
spring:
  application:
    # Identifica el servicio en las líneas de log y métricas
    name: reparto-api

reparto:
  sms:
    # Parametriza el remitente fuera del código; entre comillas para evitar conversión numérica
    remitente: "85432"
```

`src/main/java/co/reparto/api/notificacion/NotificadorSms.java` <!-- c1-yml -->

```java
package co.reparto.api.notificacion;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class NotificadorSms implements Notificador {

    private static final Logger log = LoggerFactory.getLogger(NotificadorSms.class);

    private final String remitente;

    // @Value lee la configuración externa evitando quemar el número en Java
    public NotificadorSms(@Value("${reparto.sms.remitente}") String remitente) {
        this.remitente = remitente;
    }

    @Override
    public void avisar(String cliente, String mensaje) {
        // Formato parametrizado para no concatenar cadenas si el nivel no se registra
        log.info("SMS desde {} para {}: {}", remitente, cliente, mensaje);
    }
}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:58:24.644-05:00  INFO 29782 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:58:25.702-05:00  INFO 29782 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:58:25.709-05:00  INFO 29782 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.448 seconds (process running for 1.838)
2026-12-08T22:58:25.714-05:00  INFO 29782 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 85432 para Ana Gómez: recibimos tu pedido 1
2026-12-08T22:58:25.715-05:00  INFO 29782 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 85432 para Luis Peña: recibimos tu pedido 2

$ curl -s localhost:8080/pedidos
["Pedido 1: Ana Gómez (22:58)","Pedido 2: Luis Peña (22:58)"]
```

La clave `reparto.sms.remitente` se escribe en YAML como tres niveles con sangría. El valor va entre comillas para que sea texto y no un número. `spring.application.name` es el nombre que sale en cada línea del log: `[reparto-api]`.

**Ejemplo 2 · @Profile: los pedidos de ejemplo solo en dev**

`PedidosDeEjemplo` lleva `@Profile("dev")` y se crea `application-dev.yml`, que solo se lee con ese perfil. Arranca sin perfil:

`src/main/java/co/reparto/api/pedido/PedidosDeEjemplo.java`

```java
package co.reparto.api.pedido;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
// Restringe este bean al perfil dev para no sembrar datos de prueba en producción
@Profile("dev")
public class PedidosDeEjemplo implements CommandLineRunner {

    private final PedidoService servicio;

    // Reutiliza el servicio principal para disparar también las notificaciones de prueba
    public PedidosDeEjemplo(PedidoService servicio) {
        this.servicio = servicio;
    }

    @Override
    public void run(String... args) {
        servicio.crear("Ana Gómez");
        servicio.crear("Luis Peña");
    }
}
```

`src/main/resources/application-dev.yml`

```yaml
reparto:
  sms:
    remitente: "00000"
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:58:35.176-05:00  INFO 30103 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:58:36.218-05:00  INFO 30103 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:58:36.221-05:00  INFO 30103 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.385 seconds (process running for 1.672)

$ curl -s localhost:8080/pedidos
[]
```

«No active profile set»: sin perfil, `PedidosDeEjemplo` no se creó, no hubo avisos y la lista está vacía.

**Ejemplo 3 · Arrancar con el perfil dev**

Ningún archivo cambia: el perfil se activa con la opción `--spring.profiles.active=dev` (o con la variable de entorno `SPRING_PROFILES_ACTIVE=dev`).

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:58:44.470-05:00  INFO 30497 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T22:58:46.165-05:00  INFO 30497 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:58:46.172-05:00  INFO 30497 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 2.436 seconds (process running for 3.28)
2026-12-08T22:58:46.177-05:00  INFO 30497 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T22:58:46.178-05:00  INFO 30497 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2

$ curl -s localhost:8080/pedidos
["Pedido 1: Ana Gómez (22:58)","Pedido 2: Luis Peña (22:58)"]
```

«The following 1 profile is active: "dev"»: se crearon los pedidos de ejemplo y el remitente es `00000`, porque `application-dev.yml` reemplaza el valor de `application.yml`.

#### Comprueba que funciona

1. Borra `application.properties`, guarda `application.yml` y el nuevo `NotificadorSms`, y arranca. Debes ver: `SMS desde 85432 para Ana Gómez: recibimos tu pedido 1`.
2. Marca `PedidosDeEjemplo` con `@Profile("dev")`, guarda `application-dev.yml` y arranca sin argumentos. Debes ver: `No active profile set` y luego `curl -s localhost:8080/pedidos` responde `[]`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «application.yml y perfiles (@Profile, spring.profiles.active)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la aplicación falla porque no resuelve `${reparto.sms.remitente}` → la sangría del YAML está mal; usa dos espacios por nivel, nunca tabulaciones. Con `dev` sigue saliendo `85432` → el archivo no se llama exactamente `application-dev.yml` o no está en `src/main/resources`.

### Tema 8: El error más común: NoSuchBeanDefinitionException · Aplicación · 15 min

#### Explicación

**Qué es:** el administrador busca al cocinero de la lista y nadie lo contrató. **`NoSuchBeanDefinitionException`** es la excepción que Spring lanza cuando una clase pide una dependencia y en el contenedor no hay ningún bean de ese tipo. Al arrancar, Spring Boot la resume con «required a bean of type … that could not be found».

**Para qué sirve reconocerlo:** en `reparto-api` pasa al olvidar `@Service` o `@Component`, o al poner una clase en un paquete que no está debajo de `co.reparto.api`. El mensaje dice qué clase pedía qué tipo.

**Cómo se hace:** quitas `@Service` de `PedidoService`, lees el error en `bootRun` y en `./gradlew test`, y lo devuelves.

#### Ejemplos

```animacion
sb01-error-bean
```

**Ejemplo 1 · Falta @Service**

En `PedidoService` se borran `@Service` y su `import`. El archivo compila sin errores.

`src/main/java/co/reparto/api/pedido/PedidoService.java`

```java
package co.reparto.api.pedido;

import co.reparto.api.notificacion.Notificador;
import java.time.Clock;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.beans.factory.annotation.Qualifier;

// Sin @Service a propósito: Spring no la registra como bean y falla al inyectarla
public class PedidoService {

    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    // Colección segura para concurrencia entre peticiones HTTP
    private final List<String> pedidos = new CopyOnWriteArrayList<>();
    private final Notificador notificador;
    private final Clock reloj;

    public PedidoService(@Qualifier("notificadorSms") Notificador notificador, Clock reloj) {
        this.notificador = notificador;
        this.reloj = reloj;
    }

    public String crear(String cliente) {
        String hora = LocalTime.now(reloj).format(HORA);
        String pedido = "Pedido " + (pedidos.size() + 1) + ": " + cliente + " (" + hora + ")";
        pedidos.add(pedido);
        notificador.avisar(cliente, "recibimos tu pedido " + pedidos.size());
        return pedido;
    }

    public List<String> listar() {
        // Copia defensiva inmutable para evitar mutaciones externas
        return List.copyOf(pedidos);
    }
}
```

```salida
$ ./gradlew bootRun
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:58:55.494-05:00  INFO 30848 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : No active profile set, falling back to 1 default profile: "default"
2026-12-08T22:58:56.494-05:00  WARN 30848 --- [reparto-api] [           main] ConfigServletWebServerApplicationContext : Exception encountered during context initialization - cancelling refresh attempt: org.springframework.beans.factory.UnsatisfiedDependencyException: Error creating bean with name 'pedidoController' defined in file [~/reparto-api/build/classes/java/main/co/reparto/api/pedido/PedidoController.class]: Unsatisfied dependency expressed through constructor parameter 0: No qualifying bean of type 'co.reparto.api.pedido.PedidoService' available: expected at least 1 bean which qualifies as autowire candidate. Dependency annotations: {}
2026-12-08T22:58:56.551-05:00 ERROR 30848 --- [reparto-api] [           main] o.s.b.d.LoggingFailureAnalysisReporter   : 
***************************
APPLICATION FAILED TO START
***************************
Description:
Parameter 0 of constructor in co.reparto.api.pedido.PedidoController required a bean of type 'co.reparto.api.pedido.PedidoService' that could not be found.
Action:
Consider defining a bean of type 'co.reparto.api.pedido.PedidoService' in your configuration.
```

Lee la `Description`: el parámetro 0 del constructor de `PedidoController` pide un `PedidoService` y no hay ninguno. La línea `WARN` de arriba trae el texto de la excepción: «No qualifying bean of type … available».

**Ejemplo 2 · La prueba también lo detecta**

Para ver el nombre de la excepción, agrega `testLogging` a `build.gradle.kts`: muestra cada prueba y el error completo. Ejecuta `./gradlew test`, que arranca el contenedor en la prueba que trajo el proyecto (se muestran las líneas principales).

`build.gradle.kts`

```kotlin
plugins {
	java
	// Gestiona versiones compatibles y empaqueta el JAR autocontenido
	id("org.springframework.boot") version "4.2.0"
	id("io.spring.dependency-management") version "1.1.7"
}

group = "co.reparto"
version = "0.0.1-SNAPSHOT"

java {
	toolchain {
		// Asegura compilación con Java 25 sin depender del entorno local
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
	// Expone eventos y traza completa en consola para diagnosticar fallos rápido
	testLogging {
		events("passed", "failed")
		exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
	}
}
```

```salida
$ ./gradlew test
RepartoApiApplicationTests > contextLoads() FAILED
            org.springframework.beans.factory.NoSuchBeanDefinitionException: No qualifying bean of type 'co.reparto.api.pedido.PedidoService' available: expected at least 1 bean which qualifies as autowire candidate. Dependency annotations: {}
1 test completed, 1 failed
> Task :test FAILED
BUILD FAILED in 10s
```

La prueba `contextLoads` existe para esto: falla si el contenedor no puede arrancar. La causa de fondo es `NoSuchBeanDefinitionException`.

**Ejemplo 3 · El arreglo**

`PedidoService` vuelve a tener `@Service`, como en el tema 6. `build.gradle.kts` se queda con `testLogging`.

```salida
$ ./gradlew test
RepartoApiApplicationTests > contextLoads() PASSED

BUILD SUCCESSFUL in 6s

$ ./gradlew bootRun --args='--spring.profiles.active=dev'
 :: Spring Boot ::                (v4.2.0)
2026-12-08T22:59:49.637-05:00  INFO 31780 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : The following 1 profile is active: "dev"
2026-12-08T22:59:50.655-05:00  INFO 31780 --- [reparto-api] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:59:50.660-05:00  INFO 31780 --- [reparto-api] [           main] co.reparto.api.RepartoApiApplication     : Started RepartoApiApplication in 1.325 seconds (process running for 1.571)
2026-12-08T22:59:50.664-05:00  INFO 31780 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 1
2026-12-08T22:59:50.664-05:00  INFO 31780 --- [reparto-api] [           main] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 2

$ curl -s localhost:8080/pedidos
["Pedido 1: Ana Gómez (22:59)","Pedido 2: Luis Peña (22:59)"]
```

La prueba pasa y la aplicación arranca con el perfil `dev`. Este es el proyecto con el que empieza el capítulo 2.

#### Comprueba que funciona

1. Quita `@Service` de `PedidoService`, guarda y arranca. Debes ver: `APPLICATION FAILED TO START` y `required a bean of type 'co.reparto.api.pedido.PedidoService' that could not be found.`
2. Agrega `testLogging` a `build.gradle.kts` y ejecuta `./gradlew test`. Debes ver: `RepartoApiApplicationTests > contextLoads() FAILED` y `NoSuchBeanDefinitionException`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: NoSuchBeanDefinitionException», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la prueba no muestra `PASSED` ni `FAILED` → falta el bloque `testLogging` dentro de `tasks.withType<Test>`. Con `@Service` puesto sigue fallando → falta `import org.springframework.stereotype.Service`; sin él la clase no compila.

## Autoevaluación del capítulo

```practica
id: sb1-ioc
pregunta: Con Inversión de Control (IoC), ¿quién crea y conecta los objetos (beans)?
opciones:
- Tú, con new en cada clase
- [x] El contenedor de Spring, que los crea e inyecta donde se necesitan
- La base de datos
- El navegador
pista: "Inversión": dejas de crear tú los objetos.
paso: Sin IoC, cada clase crea sus dependencias con new y queda acoplada.
paso: Con IoC, el contenedor las crea y las inyecta.
```

```practica
id: sb1-component
pregunta: ¿Qué anotación marca una clase para que Spring la gestione como bean automáticamente?
texto: @Component
texto: Component
pista: También existen sus variantes @Service y @Repository.
paso: Spring escanea el paquete buscando clases anotadas.
paso: @Component (y sus especializaciones) las registra como beans.
```
