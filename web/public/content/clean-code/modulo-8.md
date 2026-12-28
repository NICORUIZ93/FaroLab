# Módulo 8: Qué es la arquitectura hexagonal (desde cero)

**Objetivo:** entender, sin escribir Spring todavía, qué problema resuelve la arquitectura hexagonal: el adentro con las reglas y el afuera con la tecnología, los puertos (interfaces) y los adaptadores (clases que conectan una tecnología), y la regla de que todas las dependencias apuntan hacia adentro.

**Vienes de:** [Módulo 7: Refactorizar paso a paso](/curso/clean-code/7).

**Sigues con:** [Módulo 9: Tu primera hexagonal en un solo archivo](/curso/clean-code/9).

**Para practicar:** los ejemplos de Java puro van en una carpeta `hexagonal-idea`: crea el archivo que dice cada ejemplo (`Hexagono.java`, `Entregas.java` o `Main.java` con sus carpetas `adentro` y `afuera`) y ejecútalo con `java` y el nombre del archivo. El controlador de Spring y el servicio final solo se leen: se construyen en los capítulos 12 a 18.

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

En la Parte 1 aprendiste a escribir funciones, clases y pruebas limpias. La Parte 2 responde otra pregunta: ¿dónde va cada clase en un servicio de verdad, con web, base de datos y avisos? La respuesta es la **arquitectura hexagonal**. Este capítulo explica la idea sin Spring; del 9 al 12 construyes el servicio de Reparto paso a paso, desde un archivo de pocas líneas hasta Spring Boot.

![Arquitectura hexagonal: flujo de dependencias hacia el dominio](/content/figures/editorial/clean-code-hexagonal.svg)

Observa en la figura que los adaptadores (web y base de datos) apuntan siempre hacia el dominio; el dominio nunca importa frameworks.

```mermaid
flowchart LR
    c8["8 · La idea"] --> c9["9 · Un solo archivo"] --> c10["10 · El dominio"] --> c11["11 · Casos de uso y puertos"] --> c12["12 · Spring Boot"] --> c13["13 a 18 · Web, base de datos, pruebas"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class c8 nuevo
```

#### Ejemplos

```animacion
cc08-donde-estamos
```

**Ejemplo 1 · Lo que tendrás al final de la Parte 2**

Así responde el servicio de pedidos de Reparto que terminas en el capítulo 18. No tienes que escribir nada todavía: mira qué hace.

1. `./gradlew bootRun` arranca el servicio en el puerto 8080.
2. Un pedido de 2 kg se crea y responde su id y su tarifa.
3. Un pedido de 51 kg se rechaza con un mensaje que explica la regla.

```salida
$ ./gradlew bootRun
2026-12-08T22:27:23.609-05:00  INFO 11117 --- [reparto] [           main] o.s.boot.tomcat.TomcatWebServer          : Tomcat started on port 8080 (http) with context path '/'
2026-12-08T22:27:23.616-05:00  INFO 11117 --- [reparto] [           main] co.reparto.pedidos.RepartoApplication    : Started RepartoApplication in 5.309 seconds (process running for 5.673)

$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","calle":"Calle 80 # 15-20","ciudad":"Bogotá","pesoKg":2}'
{"id":"5fba15de-e2ed-403f-a6db-b1b8bffdb576","tarifa":9000}

$ curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","calle":"Carrera 7 # 72-10","ciudad":"Bogotá","pesoKg":51}'
{"detail":"El peso debe estar entre 1 y 50 kg: 51","status":422,"title":"Unprocessable Content"}
```

Por fuera se parece a cualquier servicio web. La diferencia está por dentro: la regla de los 50 kg y la tarifa viven en una clase de Java puro que no sabe que existe HTTP. Los capítulos 9 a 18 lo construyen pieza por pieza.

#### Comprueba que funciona

Este capítulo todavía no construye el servicio de la salida de arriba: eso llega en los capítulos 12 a 18. Antes de seguir, comprueba que lo del capítulo 7 quedó funcionando.

1. En la carpeta `reparto-pruebas` ejecuta `./gradlew test` (en PowerShell, `.\gradlew test`). Debes ver: las siete pruebas de `LiquidadorTest` en `PASSED`, incluida `modalidadDesconocidaSeRechaza() PASSED`, y `BUILD SUCCESSFUL`.
2. Ejecuta `java -version`. Debes ver: una primera línea con el número 25, por ejemplo `openjdk version "25.0.5.1"`. Los ejemplos de Java puro de este capítulo lo necesitan.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `modalidadDesconocidaSeRechaza()` sale en `FAILED`, quedó sin hacer el paso verde del tema 8 del capítulo 7 → copia `Modalidad.java` y `Liquidador.java` de su ejemplo 2. Si `./gradlew` no existe, estás en otra carpeta → entra a `reparto-pruebas` con `cd`.

### Tema 2: El problema: el controlador que lo hace todo · Fundamentos · 15 min

#### Explicación

**Qué es:** imagina un restaurante donde una sola persona toma el pedido, cocina, cobra y lava los platos. Funciona hasta que algo cambia. Un **controlador que lo hace todo** (fat controller) es la clase de Spring que recibe la petición HTTP y además valida, aplica las reglas del negocio, escribe el SQL y arma la respuesta.

**Para qué sirve reconocerlo:** en Reparto, cambiar la tarifa, la base de datos o el formato del JSON obliga a tocar el mismo método. Y para probar la regla de los 50 kg hay que arrancar Spring, la base de datos y una petición HTTP.

**Cómo se hace:** lees el controlador real, cuentas sus cuatro trabajos y lo llamas con `curl`: un pedido bueno, uno de 51 kg y uno con el peso escrito como texto.

#### Ejemplos

```animacion
cc08-controlador-gordo
```

**Ejemplo 1 · Un controlador con cuatro trabajos**

Este es un proyecto real de Spring Boot (Spring Web, JDBC y H2) con un solo controlador. Solo lo vas a leer: cómo se crea un proyecto así se ve en el capítulo 12. La tabla la crea `schema.sql` al arrancar.

`src/main/java/co/reparto/pedidos/PedidoController.java`

```java
package co.reparto.pedidos;

import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PedidoController {

    private final JdbcClient db;

    public PedidoController(JdbcClient db) {
        this.db = db;
    }

    @PostMapping("/pedidos")
    ResponseEntity<?> crear(@RequestBody Map<String, Object> body) {
        // 1. Validación
        String cliente = (String) body.get("cliente");
        String ciudad = (String) body.get("ciudad");
        int pesoKg = (Integer) body.get("pesoKg");
        if (cliente == null || cliente.isBlank()) {
            return ResponseEntity.badRequest().body("Falta el cliente");
        }
        // 2. Reglas del negocio
        if (pesoKg < 1 || pesoKg > 50) {
            return ResponseEntity.badRequest().body("El peso debe estar entre 1 y 50 kg");
        }
        long tarifa = 6000 + 1500L * pesoKg;
        // 3. SQL
        db.sql("INSERT INTO pedidos (cliente, ciudad, peso_kg, tarifa, estado) VALUES (?, ?, ?, ?, 'CREADO')")
                .params(cliente, ciudad, pesoKg, tarifa)
                .update();
        // 4. HTTP
        return ResponseEntity.status(201).body(Map.of("cliente", cliente, "tarifa", tarifa));
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@RestController`: la clase recibe peticiones web y responde datos.
- `@PostMapping`: atiende las peticiones POST (crear).

`src/main/resources/schema.sql`

```sql
-- Tabla única del ejemplo: todo el pedido cabe en una fila
CREATE TABLE pedidos (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  cliente VARCHAR(100),
  ciudad VARCHAR(100),
  peso_kg INT,
  -- La tarifa ya calculada se guarda para no recalcularla al consultar
  tarifa BIGINT,
  -- Estado como texto libre (por ejemplo CREADO): la base no impide guardar uno mal escrito
  estado VARCHAR(20)
);
```

```salida
$ curl -i -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","ciudad":"Bogotá","pesoKg":2}'
HTTP/1.1 201
{"cliente":"Ana Gómez","tarifa":9000}
```

Funciona: `201` y la tarifa de 2 kg, $9.000. Pero en el método `crear` hay cuatro trabajos distintos, marcados con los comentarios `// 1.` a `// 4.`: leer y validar el JSON, aplicar las reglas, escribir el SQL y armar la respuesta HTTP.

**Ejemplo 2 · La regla está escondida en el HTTP**

El mismo controlador, sin cambios, con un pedido de 51 kg.

```salida
$ curl -i -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","ciudad":"Bogotá","pesoKg":51}'
HTTP/1.1 400
El peso debe estar entre 1 y 50 kg
```

La regla «máximo 50 kg» se cumple, pero solo existe dentro de un método que recibe un `Map` de HTTP y devuelve un `ResponseEntity`. Para usarla desde otro lugar (una app, un proceso nocturno, una prueba) hay que pasar por HTTP.

**Ejemplo 3 · Un detalle del JSON rompe todo**

Ahora el peso llega como texto: `"pesoKg":"2"` en vez de `"pesoKg":2`.

```salida
$ curl -i -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","ciudad":"Bogotá","pesoKg":"2"}'
HTTP/1.1 500
{"timestamp":"2026-12-09T03:28:00.657Z","status":500,"error":"Internal Server Error","path":"/pedidos"}
```

La línea `int pesoKg = (Integer) body.get("pesoKg");` falla con `ClassCastException` y el cliente recibe un `500` que no explica nada. Leer el JSON, validar y decidir están revueltos, así que un error de formato parece un error del servidor.

#### Comprueba que funciona

Este controlador es solo para leer: todavía no tienes un proyecto de Spring donde ejecutarlo (se crea en el capítulo 12). Por eso la comprobación aquí es de lectura, contra el código y las salidas del tema.

1. Con la línea `long tarifa = 6000 + 1500L * pesoKg;`, calcula a mano la tarifa de 2 kg. Debes ver: `9000`, el mismo número de la respuesta `{"cliente":"Ana Gómez","tarifa":9000}`.

2. Busca la línea `int pesoKg = (Integer) body.get("pesoKg");`. Debes ver: que convierte el peso a número sin revisar si llegó como texto; por eso `"pesoKg":"2"` termina en `HTTP/1.1 500`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El problema: el controlador que lo hace todo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si tu cuenta del paso 1 da `15000`, sumaste antes de multiplicar → primero `1500 × 2 = 3000` y después `6000 + 3000`. Si no encuentras la regla de los 50 kg, está en el bloque `// 2.`, en la condición `pesoKg > 50`.

### Tema 3: La idea del hexágono: adentro y afuera · Fundamentos · 15 min

#### Explicación

**Qué es:** en un restaurante, la cocina guarda las recetas; los meseros, los domiciliarios y la caja están afuera y cambian sin que cambien las recetas. La **arquitectura hexagonal** (hexagonal architecture), también llamada **puertos y adaptadores** (ports and adapters), pone adentro las reglas del negocio, el **dominio**, y afuera la tecnología: web, base de datos, correo.

**Para qué sirve:** la regla de los 50 kg y la tarifa de Reparto son las mismas si el pedido llega por la web o por WhatsApp, y si se guarda en H2 o en PostgreSQL. Separarlas permite cambiar lo de afuera sin tocarlas y probarlas en milisegundos.

**Cómo se hace:** sacas las reglas a una clase que no importa nada de Spring ni de SQL, y lo de afuera la llama. El hexágono es solo un dibujo: no importa que tenga seis lados.

```mermaid
flowchart LR
    subgraph afuera1["Afuera: quien usa la aplicación"]
        web["Web (HTTP)"]
        cons["Consola"]
        prueba["Pruebas"]
    end
    subgraph hexagono["Adentro: el hexágono"]
        reglas["Reglas de Reparto<br/>peso máximo, tarifa"]
    end
    subgraph afuera2["Afuera: lo que la aplicación usa"]
        bd[("Base de datos")]
        correo["Correo / SMS"]
    end
    web --> reglas
    cons --> reglas
    prueba --> reglas
    reglas --> bd
    reglas --> correo
```

#### Ejemplos

```animacion
cc08-hexagono
```

**Ejemplo 1 · Las reglas, solas**

Las dos reglas del controlador salen a una clase `Reglas` que no sabe nada de HTTP ni de SQL. La consola es lo de afuera: solo muestra.

`Hexagono.java`

```java
public class Hexagono {

    // Afuera: la consola. Muestra resultados y no decide nada.
    public static void main(String[] args) {
        System.out.println("2 kg cuestan $" + Reglas.tarifa(2));
        System.out.println("¿Se aceptan 51 kg? " + Reglas.pesoPermitido(51));
    }
}

// Adentro: las reglas de Reparto. Sin pantallas, sin internet, sin base de datos.
class Reglas {

    static boolean pesoPermitido(int pesoKg) {
        return pesoKg >= 1 && pesoKg <= 50;
    }

    static long tarifa(int pesoKg) {
        return 6_000 + 1_500L * pesoKg;
    }
}
```

```salida
$ java Hexagono.java
2 kg cuestan $9000
¿Se aceptan 51 kg? false
```

`Reglas` es el **adentro**: se puede usar y probar sin arrancar nada. `main` es el **afuera**: hoy es la consola, mañana puede ser un controlador web que llama a los mismos dos métodos.

**Ejemplo 2 · Dos de afuera, unas mismas reglas**

Dos piezas de afuera distintas usan las mismas reglas: una pantalla de consola y una prueba rápida.

`Hexagono.java`

```java
public class Hexagono {

    public static void main(String[] args) {
        PantallaDeConsola.mostrar(2);
        PruebaRapida.revisar();
    }
}

// Afuera 1: una pantalla de consola.
class PantallaDeConsola {

    static void mostrar(int pesoKg) {
        System.out.println(pesoKg + " kg cuestan $" + Reglas.tarifa(pesoKg));
    }
}

// Afuera 2: una prueba rápida, sin pantalla de por medio.
class PruebaRapida {

    static void revisar() {
        boolean bien = Reglas.tarifa(2) == 9_000 && !Reglas.pesoPermitido(51);
        System.out.println(bien ? "Prueba de las reglas: OK" : "Prueba de las reglas: FALLÓ");
    }
}

// Adentro: las reglas de Reparto. Sin pantallas, sin internet, sin base de datos.
class Reglas {

    static boolean pesoPermitido(int pesoKg) {
        return pesoKg >= 1 && pesoKg <= 50;
    }

    static long tarifa(int pesoKg) {
        return 6_000 + 1_500L * pesoKg;
    }
}
```

```salida
$ java Hexagono.java
2 kg cuestan $9000
Prueba de las reglas: OK
```

`Reglas` no cambió ni una línea. Mientras el adentro no dependa de quién lo llama, puedes sumar piezas de afuera (web, consola, pruebas) sin tocarlo. Esa es la idea entera del hexágono.

#### Comprueba que funciona

1. En la carpeta `hexagonal-idea`, guarda el ejemplo 1 como `Hexagono.java` y ejecuta `java Hexagono.java`. Debes ver: `2 kg cuestan $9000` y `¿Se aceptan 51 kg? false`. Las reglas funcionan sin HTTP ni base de datos.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La idea del hexágono: adentro y afuera», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sale `Prueba de las reglas: FALLÓ`, cambiaste un número de `Reglas` al copiar → la tarifa de 2 kg debe dar 9000. Si Java dice que no encuentra la clase principal, la clase `Hexagono` debe ser la primera del archivo, como en el ejemplo.

### Tema 4: Puertos: los enchufes · Fundamentos · 15 min

#### Explicación

**Qué es:** el enchufe de la pared dice qué forma debe tener lo que se conecta, sin importarle si es una nevera o un cargador. Un **puerto** (port) es una interfaz de Java que el centro define para hablar con el mundo. Hay dos: el **puerto de entrada** dice qué ofrece el centro y el **puerto de salida** dice qué necesita de afuera.

**Para qué sirve:** cuando un pedido de Reparto se entrega, hay que avisarle al cliente. Con el puerto de salida `Notificador`, el centro dice «avisa» sin elegir correo, SMS o WhatsApp. Con el puerto de entrada `EntregarPedido`, quien lo usa no ve cómo funciona por dentro.

**Cómo se hace:** escribes la interfaz `Notificador` y el servicio la recibe en su constructor; después escribes la interfaz `EntregarPedido` y el servicio la implementa.

#### Ejemplos

```animacion
cc08-puertos
```

**Ejemplo 1 · Un puerto de salida: Notificador**

Cuando se entrega un pedido, Reparto le avisa al cliente. El centro define el puerto `Notificador` y lo recibe en su constructor. Para poder ejecutarlo hace falta algo que lo cumpla: un adaptador mínimo que escribe en la consola.

`Entregas.java`

```java
public class Entregas {

    public static void main(String[] args) {
        ServicioEntregas servicio = new ServicioEntregas(new NotificadorConsola());
        servicio.entregar("Ana Gómez");
    }
}

interface Notificador {
    void avisar(String cliente, String mensaje);
}

// Adentro: el centro solo conoce el puerto.
class ServicioEntregas {

    private final Notificador notificador;

    ServicioEntregas(Notificador notificador) {
        this.notificador = notificador;
    }

    void entregar(String cliente) {
        notificador.avisar(cliente, "Tu pedido fue entregado");
    }
}

class NotificadorConsola implements Notificador {
    public void avisar(String cliente, String mensaje) {
        System.out.println("[consola] " + cliente + ": " + mensaje);
    }
}
```

```salida
$ java Entregas.java
[consola] Ana Gómez: Tu pedido fue entregado
```

`ServicioEntregas` dice «avísale al cliente» sin saber cómo. Quien decide el cómo es `main`, con `new NotificadorConsola()`. El puerto es la interfaz; el adaptador es la clase que la cumple.

**Ejemplo 2 · Un puerto de entrada: EntregarPedido**

El centro también dice qué ofrece: el puerto de entrada `EntregarPedido`. `ServicioEntregas` lo cumple, y la consola solo conoce ese puerto.

`Entregas.java`

```java
public class Entregas {

    public static void main(String[] args) {
        EntregarPedido entregarPedido = new ServicioEntregas(new NotificadorConsola());
        entregarPedido.entregar("Ana Gómez");
        entregarPedido.entregar("Luis Peña");
    }
}

// Adentro: el puerto de entrada. Dice QUÉ ofrece el centro a quien lo use.
interface EntregarPedido {
    void entregar(String cliente);
}

// Adentro: el puerto de salida. Dice QUÉ necesita el centro, no CÓMO se hace.
interface Notificador {
    void avisar(String cliente, String mensaje);
}

class ServicioEntregas implements EntregarPedido {

    private final Notificador notificador;

    ServicioEntregas(Notificador notificador) {
        this.notificador = notificador;
    }

    public void entregar(String cliente) {
        notificador.avisar(cliente, "Tu pedido fue entregado");
    }
}

// Afuera: un adaptador que cumple el puerto escribiendo en la consola.
class NotificadorConsola implements Notificador {
    public void avisar(String cliente, String mensaje) {
        System.out.println("[consola] " + cliente + ": " + mensaje);
    }
}
```

```salida
$ java Entregas.java
[consola] Ana Gómez: Tu pedido fue entregado
[consola] Luis Peña: Tu pedido fue entregado
```

Ahora hay un puerto a cada lado del centro: por `EntregarPedido` entran los pedidos (lo usa la consola) y por `Notificador` salen los avisos (lo cumple el adaptador). Los dos los define el centro.

#### Comprueba que funciona

1. Guarda el ejemplo 1 como `Entregas.java` y ejecuta `java Entregas.java`. Debes ver: `[consola] Ana Gómez: Tu pedido fue entregado`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Puertos: los enchufes», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el compilador dice que `ServicioEntregas` no es abstracta y no sobrescribe `entregar`, al método le falta `public` → los métodos que cumplen una interfaz deben ser `public`. Si sale `NullPointerException`, `main` creó el servicio sin pasarle `new NotificadorConsola()`.

### Tema 5: Adaptadores: los adaptadores de viaje · Fundamentos · 15 min

#### Explicación

**Qué es:** en otro país tu cargador no entra en la pared, así que pones un adaptador de viaje en medio. Un **adaptador** (adapter) es la clase que conecta un puerto con una tecnología concreta. Los **adaptadores de entrada** (un controlador web, la consola) llaman a un puerto de entrada; los **adaptadores de salida** (base de datos, SMS) cumplen un puerto de salida.

**Para qué sirve:** Reparto puede pasar de avisar por consola a avisar por SMS cambiando una línea, y probar el servicio con un adaptador falso, sin tocar `ServicioEntregas`.

**Cómo se hace:** escribes otra clase que hace `implements Notificador`, cambias en `main` la línea que elige el adaptador y ejecutas.

#### Ejemplos

```animacion
cc08-adaptadores
```

**Ejemplo 1 · Cambiar la consola por SMS**

Se agrega un segundo adaptador para el mismo puerto: `NotificadorSms` (aquí el SMS se simula en la pantalla). En `main` cambia solo la línea que elige el adaptador.

`Entregas.java`

<details>
<summary>Red de seguridad: ver código completo (51 líneas)</summary>

```java
public class Entregas {

    public static void main(String[] args) {
        EntregarPedido entregarPedido = new ServicioEntregas(new NotificadorSms("300 123 4567"));
        entregarPedido.entregar("Ana Gómez");
    }
}

// Adentro: el puerto de entrada. Dice QUÉ ofrece el centro a quien lo use.
interface EntregarPedido {
    void entregar(String cliente);
}

// Adentro: el puerto de salida. Dice QUÉ necesita el centro, no CÓMO se hace.
interface Notificador {
    void avisar(String cliente, String mensaje);
}

// Adentro: el centro cumple el puerto de entrada y usa el de salida.
class ServicioEntregas implements EntregarPedido {

    private final Notificador notificador;

    ServicioEntregas(Notificador notificador) {
        this.notificador = notificador;
    }

    public void entregar(String cliente) {
        notificador.avisar(cliente, "Tu pedido fue entregado");
    }
}

// Afuera: un adaptador que cumple el puerto escribiendo en la consola.
class NotificadorConsola implements Notificador {
    public void avisar(String cliente, String mensaje) {
        System.out.println("[consola] " + cliente + ": " + mensaje);
    }
}

class NotificadorSms implements Notificador {

    private final String celular;

    NotificadorSms(String celular) {
        this.celular = celular;
    }

    public void avisar(String cliente, String mensaje) {
        System.out.println("[SMS a " + celular + "] " + mensaje + ", " + cliente);
    }
}
```

</details>

```salida
$ java Entregas.java
[SMS a 300 123 4567] Tu pedido fue entregado, Ana Gómez
```

`ServicioEntregas`, `Notificador` y `EntregarPedido` quedaron iguales. Un adaptador es como el adaptador de enchufe de un viaje: cambias la pieza que toca la pared y el aparato sigue igual.

**Ejemplo 2 · Un adaptador falso para probar**

Un tercer adaptador, `NotificadorFalso`, no envía nada: anota los avisos en una lista para revisarlos.

`Entregas.java`

<details>
<summary>Red de seguridad: ver código completo (69 líneas)</summary>

```java
import java.util.ArrayList;
import java.util.List;

public class Entregas {

    public static void main(String[] args) {
        NotificadorFalso falso = new NotificadorFalso();
        EntregarPedido entregarPedido = new ServicioEntregas(falso);

        entregarPedido.entregar("Ana Gómez");

        System.out.println("Avisos anotados: " + falso.avisos);
        System.out.println(falso.avisos.size() == 1 ? "Prueba: OK" : "Prueba: FALLÓ");
    }
}

// Adentro: el puerto de entrada. Dice QUÉ ofrece el centro a quien lo use.
interface EntregarPedido {
    void entregar(String cliente);
}

// Adentro: el puerto de salida. Dice QUÉ necesita el centro, no CÓMO se hace.
interface Notificador {
    void avisar(String cliente, String mensaje);
}

// Adentro: el centro cumple el puerto de entrada y usa el de salida.
class ServicioEntregas implements EntregarPedido {

    private final Notificador notificador;

    ServicioEntregas(Notificador notificador) {
        this.notificador = notificador;
    }

    public void entregar(String cliente) {
        notificador.avisar(cliente, "Tu pedido fue entregado");
    }
}

// Afuera: un adaptador que cumple el puerto escribiendo en la consola.
class NotificadorConsola implements Notificador {
    public void avisar(String cliente, String mensaje) {
        System.out.println("[consola] " + cliente + ": " + mensaje);
    }
}

// Afuera: otro adaptador para el mismo puerto (el SMS se simula en pantalla).
class NotificadorSms implements Notificador {

    private final String celular;

    NotificadorSms(String celular) {
        this.celular = celular;
    }

    public void avisar(String cliente, String mensaje) {
        System.out.println("[SMS a " + celular + "] " + mensaje + ", " + cliente);
    }
}

class NotificadorFalso implements Notificador {

    final List<String> avisos = new ArrayList<>();

    public void avisar(String cliente, String mensaje) {
        avisos.add(cliente + ": " + mensaje);
    }
}
```

</details>

```salida
$ java Entregas.java
Avisos anotados: [Ana Gómez: Tu pedido fue entregado]
Prueba: OK
```

Con el adaptador falso se revisa el centro sin SMS, sin red y en milisegundos. Es la base de las pruebas de los capítulos 11 y 17.

#### Comprueba que funciona

1. Guarda el ejemplo 1 (con `NotificadorSms`) como `Entregas.java` y ejecuta `java Entregas.java`. Debes ver: `[SMS a 300 123 4567] Tu pedido fue entregado, Ana Gómez`. Cambió el adaptador; el servicio no.
2. Cambia por el ejemplo 2, con `NotificadorFalso`, y ejecuta. Debes ver: `Avisos anotados: [Ana Gómez: Tu pedido fue entregado]` y `Prueba: OK`, sin ninguna línea de SMS ni de consola.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Adaptadores: los adaptadores de viaje», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 1 sale todavía `[consola] ...`, en `main` sigue `new NotificadorConsola()` → cámbialo por `new NotificadorSms(...)`. Si en el paso 2 sale `Prueba: FALLÓ` o la lista vacía, al servicio le pasaste otro adaptador en vez de `falso`.


### Tema 6: La regla de dependencias (Dependency Rule) · Aplicación · 20 min

#### Explicación

**Qué es:** el enchufe de la pared no sabe qué aparatos existen; cada aparato sí sabe la forma del enchufe. La **regla de dependencias** (Dependency Rule) dice que en el código pasa lo mismo: los `import`, los `new` y los tipos apuntan siempre hacia adentro. El centro no nombra nada de afuera.

**Para qué sirve:** en Reparto, si el centro importa la clase del proveedor de SMS, un cambio del proveedor rompe la clase de las reglas. Con las flechas hacia adentro, ese cambio solo toca el adaptador.

**Cómo se hace:** pones el centro en el paquete `adentro` y la tecnología en `afuera`, revisas los `import` con `grep`, provocas el error real y lo arreglas con un puerto que define el centro.

#### Ejemplos

```animacion
cc08-dependencias
```

**Ejemplo 1 · El centro importa al de afuera**

Tres archivos en una carpeta: `Main.java`, `adentro/ServicioEntregas.java` y `afuera/NotificadorSms.java`. El centro importa la clase del proveedor de SMS y crea su propio objeto.

`Main.java`

```java
import adentro.ServicioEntregas;

// Punto de entrada: solo arranca el servicio con un cliente de prueba
public class Main {

    public static void main(String[] args) {
        new ServicioEntregas().entregar("Ana Gómez");
    }
}
```

`adentro/ServicioEntregas.java`

```java
package adentro;

import afuera.NotificadorSms;

public class ServicioEntregas {

    private final NotificadorSms sms = new NotificadorSms("300 123 4567"); // El servicio crea su propio SMS; no hay forma de cambiar el proveedor sin editarlo

    public void entregar(String cliente) { // La línea siguiente depende del nombre exacto del método del proveedor
        sms.enviar("Tu pedido fue entregado, " + cliente);
    }
}
```

`afuera/NotificadorSms.java`

```java
package afuera;

public class NotificadorSms {

    private final String celular;

    public NotificadorSms(String celular) {
        this.celular = celular;
    }

    public void enviar(String texto) { // Si el proveedor renombra este método, se rompe quien lo use
        System.out.println("[SMS a " + celular + "] " + texto);
    }
}
```

```salida
$ java Main.java
[SMS a 300 123 4567] Tu pedido fue entregado, Ana Gómez

$ grep -rn "^import" adentro afuera | sort
adentro/ServicioEntregas.java:3:import afuera.NotificadorSms;
```

Funciona, pero `grep` muestra la flecha al revés: `adentro` importa `afuera`. El centro depende de un detalle técnico que no controla.

**Ejemplo 2 · Cambia el proveedor y se rompe el centro**

El proveedor de SMS renombra su método `enviar` por `mandar`. Solo cambia `afuera/NotificadorSms.java`.

En `afuera/NotificadorSms.java` la línea `public void enviar(String texto) {` pasa a ser `public void mandar(String texto) {`. Los otros dos archivos quedan igual que en el ejemplo 1.

```salida
$ java Main.java
adentro/ServicioEntregas.java:10: error: cannot find symbol
        sms.enviar("Tu pedido fue entregado, " + cliente);
           ^
  symbol:   method enviar(String)
  location: variable sms of type NotificadorSms
1 error
error: compilation failed
```

El error está en `adentro/ServicioEntregas.java`, aunque ninguna regla de Reparto cambió. Cuando las dependencias apuntan hacia afuera, cada cambio de afuera rompe el centro.

**Ejemplo 3 · Las flechas hacia adentro**

El arreglo: el centro define el puerto `adentro/Notificador.java` y lo recibe. El adaptador de afuera lo cumple y traduce al método del proveedor. `main` conecta las piezas.

`adentro/Notificador.java`

```java
package adentro;

/** Puerto de salida: lo define el centro, con sus propias palabras. */
public interface Notificador {
    void avisar(String cliente, String mensaje);
}
```

`adentro/ServicioEntregas.java`

```java
package adentro;

public class ServicioEntregas {

    private final Notificador notificador; // Recibe el notificador por constructor; quien arma el programa decide cuál usar

    public ServicioEntregas(Notificador notificador) {
        this.notificador = notificador;
    }

    public void entregar(String cliente) {
        notificador.avisar(cliente, "Tu pedido fue entregado"); // Habla en el idioma del centro (avisar), no en el del proveedor (enviar)
    }
}
```

`afuera/NotificadorSms.java`

```java
package afuera;

import adentro.Notificador;

/** Adaptador: traduce el puerto del centro al método del proveedor de SMS. */
public class NotificadorSms implements Notificador {

    private final String celular;

    public NotificadorSms(String celular) {
        this.celular = celular;
    }

    @Override
    public void avisar(String cliente, String mensaje) {
        mandar(mensaje + ", " + cliente);
    }

    private void mandar(String texto) {
        System.out.println("[SMS a " + celular + "] " + texto);
    }
}
```

`Main.java`

```java
import adentro.ServicioEntregas;
import afuera.NotificadorSms;

// Main es el único que conoce ambos lados y los conecta
public class Main {

    public static void main(String[] args) {
        // Aquí se elige el proveedor; cambiarlo no toca el centro
        ServicioEntregas servicio = new ServicioEntregas(new NotificadorSms("300 123 4567"));
        servicio.entregar("Ana Gómez");
    }
}
```

```salida
$ java Main.java
[SMS a 300 123 4567] Tu pedido fue entregado, Ana Gómez

$ grep -rn "^import" adentro afuera | sort
afuera/NotificadorSms.java:3:import adentro.Notificador;
```

Ahora `adentro` no importa nada y `afuera` importa `adentro`: todas las flechas apuntan hacia el centro. Si el proveedor cambia otra vez su método, solo se toca `NotificadorSms`.

#### Comprueba que funciona

1. Crea `Main.java`, `adentro/ServicioEntregas.java` y `afuera/NotificadorSms.java` como en el ejemplo 1 y, desde la carpeta que contiene `Main.java`, ejecuta `java Main.java`. Debes ver: `[SMS a 300 123 4567] Tu pedido fue entregado, Ana Gómez`.
2. Ejecuta `grep -rn "^import" adentro afuera | sort` (en Windows, usa la terminal de Git Bash). Debes ver: `adentro/ServicioEntregas.java:3:import afuera.NotificadorSms;`, la flecha al revés.
3. Cambia `enviar` por `mandar` en `afuera/NotificadorSms.java` y ejecuta `java Main.java`. Debes ver: `adentro/ServicioEntregas.java:10: error: cannot find symbol`. Se rompió el centro por un cambio de afuera.
4. Deja los cuatro archivos del ejemplo 3, ejecuta `java Main.java` y el mismo `grep`. Debes ver: la línea del SMS otra vez y, como único import, `afuera/NotificadorSms.java:3:import adentro.Notificador;`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La regla de dependencias (Dependency Rule)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si Java dice que no encuentra el paquete `adentro`, ejecutaste el comando desde dentro de una subcarpeta → vuelve a la carpeta donde está `Main.java`. Si el paso 4 todavía muestra `import afuera`, quedó la versión vieja de `adentro/ServicioEntregas.java`.


### Tema 7: El mapa de Reparto: dónde va cada pieza · Aplicación · 10 min

#### Explicación

**Qué es:** el plano de una casa antes de construirla: dice dónde va la cocina y dónde los baños. Este es el plano del servicio de pedidos de Reparto, con los nombres reales de sus clases: `Pedido` (dominio), `CrearPedidoUseCase` (puerto de entrada), `PedidoService` (servicio), `PedidoRepository` y `Notificador` (puertos de salida) y sus adaptadores.

**Para qué sirve:** en los capítulos 9 a 18 vas a escribir estas clases una por una. Con el plano sabes en todo momento qué pieza estás haciendo y de qué lado del hexágono va.

**Cómo se hace:** lees el diagrama de izquierda a derecha y lo comparas con los archivos del proyecto final, agrupados por paquete.

```mermaid
flowchart LR
    web["PedidoController<br/>adaptador de entrada"] --> uc(["CrearPedidoUseCase<br/>puerto de entrada"])
    uc --> servicio["PedidoService<br/>servicio de aplicación"]
    servicio --> pedido["Pedido, Dinero, Direccion<br/>dominio"]
    servicio --> repo(["PedidoRepository<br/>puerto de salida"])
    servicio --> notif(["Notificador<br/>puerto de salida"])
    jpa["PedidoPersistenceAdapter<br/>adaptador de salida"] -.-> repo
    aviso["NotificadorEnConsola<br/>adaptador de salida"] -.-> notif
    config["PedidoConfig<br/>conecta las piezas"] -.-> servicio
```

#### Ejemplos

```animacion
cc08-mapa
```

**Ejemplo 1 · Las piezas en el proyecto del capítulo 18**

Así se reparten las clases de producción del servicio final en paquetes. Cada nombre del diagrama de arriba es un archivo.

```salida
$ find . -path "*/src/main/*" -name "*.java" | sed "s|.*/co/reparto/pedidos/||" | sort
RepartoApplication.java
adapter/in/web/AsignarConductorRequest.java
adapter/in/web/CrearPedidoRequest.java
adapter/in/web/ErroresWeb.java
adapter/in/web/PedidoController.java
adapter/in/web/PedidoCreadoResponse.java
adapter/in/web/PedidoResponse.java
adapter/out/notificacion/NotificadorEnConsola.java
adapter/out/notificacion/NotificadorRestClient.java
adapter/out/persistence/PedidoJpaEntity.java
adapter/out/persistence/PedidoJpaRepository.java
adapter/out/persistence/PedidoPersistenceAdapter.java
application/port/in/AsignarConductorCommand.java
application/port/in/AsignarConductorUseCase.java
application/port/in/ConsultarPedidoUseCase.java
application/port/in/CrearPedidoCommand.java
application/port/in/CrearPedidoUseCase.java
application/port/in/MarcarEntregadoUseCase.java
application/port/in/PedidoCreado.java
application/port/out/Notificador.java
application/port/out/PedidoRepository.java
application/service/PedidoService.java
config/PedidoConfig.java
domain/Dinero.java
domain/Direccion.java
domain/EstadoPedido.java
domain/Pedido.java
domain/PedidoId.java
domain/PedidoNoEncontradoException.java
domain/ReglaDeNegocioException.java
```

`domain` es el centro; `application/port/in` y `application/port/out` son los puertos; `application/service` cumple los casos de uso; `adapter/in` y `adapter/out` son los adaptadores; `config` los conecta. En el capítulo 9 empiezas a escribir los primeros, en un solo archivo.

#### Comprueba que funciona

El proyecto del capítulo 18 todavía no existe en tu computador, así que este tema se comprueba leyendo el diagrama y la lista de archivos del ejemplo.

1. Ahora los de salida. Debes ver: `PedidoRepository` y `Notificador` en `application/port/out/`, y sus adaptadores `PedidoPersistenceAdapter` y `NotificadorEnConsola` dentro de `adapter/out/`.

**Rompe y comprueba · 2 min:** en `adentro/ServicioEntregas.java` añade `import afuera.NotificadorSms;` y ejecuta `java Main.java`: sigue funcionando, porque el compilador no vigila la regla. `grep -rn "^import afuera" adentro` sí la delata: el centro ahora depende de afuera. Borra la línea.

**Si no ves eso:** si ubicas `PedidoRepository` en `adapter/out/persistence/`, confundiste el puerto con el adaptador → el puerto es la interfaz y vive en `application/port/out/`; el adaptador es la clase que la cumple. Si buscas `PedidoConfig`, está en `config/`, fuera del centro.


## Autoevaluación del capítulo

```practica
id: cc8-regla
pregunta: La regla de dependencias de la arquitectura hexagonal dice que las dependencias apuntan...
opciones:
- Del dominio hacia la base de datos
- [x] Desde afuera (infraestructura) hacia adentro (dominio), nunca al revés
- En cualquier dirección
- Del dominio hacia el framework
pista: El núcleo no sabe nada del exterior.
paso: El dominio (adentro) no conoce la BD ni el framework (afuera).
paso: Los adaptadores externos dependen del dominio, no al contrario.
```

```practica
id: cc8-puertos
pregunta: En la hexagonal, ¿qué son los "puertos"?
opciones:
- Números de red
- [x] Interfaces que definen cómo el dominio habla con el exterior
- Clases concretas de la base de datos
- Archivos de configuración
pista: El enchufe; el adaptador es lo que se conecta a él.
paso: Un puerto es una interface que el dominio define.
paso: Los adaptadores la implementan para conectar con web, BD, etc.
```
