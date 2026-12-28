# Módulo 12: Patrones de diseño y evolución de APIs en Java moderno

**Objetivo:** aplicar los patrones de diseño que realmente aportan claridad en **Java 25** (**Builder** con validación en `build()`, **Strategy + Factory** con `Map` y lambdas, **Decorator** componible), ocultar detalles internos detrás de fábricas y evolucionar interfaces públicas sin romper clientes existentes mediante `default` methods y `@Deprecated(since, forRemoval)`.

**Vienes de:** [Módulo 11: Programación de red y APIs HTTP con java.net.http.HttpClient](/curso/java/11).

**Sigues con:** [Módulo 13: Sistema de módulos (JPMS) y extensibilidad con ServiceLoader](/curso/java/13).

## Aprende construyendo

### Tema 1: Builder fluido con validación de invariantes en build() · Experto · 60 min

#### Explicación

Cuando una configuración de negocio tiene múltiples parámetros opcionales del mismo tipo —por ejemplo `destino`, `timeoutMs` y `reintentos`—, crear constructores telescópicos o dejar *setters* sueltos expone al sistema a objetos parcialmente configurados o inconsistentes (`timeoutMs = -100`).

El patrón **Builder fluido** separa la construcción paso a paso (`ConfiguracionEnvio.builder("Bogotá").timeoutMs(800).reintentos(3)`) de la creación final en **`build()`**. La regla clave es **validar las invariantes dentro de `build()`** antes de invocar el constructor privado: si algún parámetro es inválido, falla de inmediato antes de devolver un objeto roto.

#### Ejemplos

```animacion
j12-builder-invariantes
```

[Laboratorio visual interactivo: Patrones modernos en Java](/visuals/temas/java/modulo-12-patrones.html)

**Fragmento del Builder con validación en `DemoPatronesAurora.java`:**

```java
public ConfiguracionEnvio build() {
    // Valida invariantes antes de construir el objeto inmutable y no al usar setters
    if (destino == null || destino.isBlank()) {
        throw new IllegalStateException("El destino es obligatorio");
    }
    if (timeoutMs <= 0) {
        throw new IllegalStateException("timeoutMs debe ser > 0, recibido=" + timeoutMs);
    }
    if (reintentos < 0 || reintentos > 5) {
        throw new IllegalStateException("reintentos debe estar entre 0 y 5, recibido=" + reintentos);
    }
    return new ConfiguracionEnvio(this);
}
```

```bash
javac DemoPatronesAurora.java && java DemoPatronesAurora
```

```salida
Invariante rechazada en build(): timeoutMs debe ser > 0, recibido=-100
Builder válido: ConfiguracionEnvio[destino=Bogotá, timeoutMs=800, reintentos=3]
```

#### Comprueba que funciona

1. Verifica que `.timeoutMs(-100).build()` lanza `IllegalStateException` antes de construir el objeto, mientras `.timeoutMs(800).reintentos(3).build()` imprime el objeto completo.
2. **Rompe y comprueba · 2 min:** pasa `.reintentos(9).build()` y verifica cómo `build()` detiene la creación con el mensaje exacto `reintentos debe estar entre 0 y 5, recibido=9`.

---

### Tema 2: Strategy y Factory idiomáticos con interfaces funcionales y Map inmutable · Experto · 60 min

#### Explicación

En Java clásico era habitual crear una interfaz `EstrategiaDescuento` y cinco archivos separados con una sola línea de lógica en cada uno. En Java 25, cuando la estrategia equivale a una transformación pura (`monto -> resultado`), **un `Map<String, UnaryOperator<Long>>` inmutable actúa como Factory y Strategy a la vez**.

Añadir o quitar una campaña comercial (`"ESTANDAR"`, `"VIP"`, `"MAYORISTA"`) se reduce a una entrada declarativa en el mapa, y `getOrDefault(...)` garantiza un comportamiento seguro ante códigos desconocidos sin cadenas interminables de `if/else`.

#### Ejemplos

```animacion
j12-strategy-factory
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Nivel["Código cliente ('VIP')"] --> Factory["Map.of(...) Factory + Strategy"]
  Factory -->|"Clave encontrada"| Vip["m -> Math.round(m * 0.85)"]
  Factory -->|"Clave desconocida"| Est["Fallback ESTANDAR (m -> m)"]
```

**Uso verificado en `DemoPatronesAurora.java`:**

```java
// Tabla inmutable de estrategias que evita if/switch extensos por perfil de cliente
Map<String, UnaryOperator<Long>> estrategias = Map.of(
        "ESTANDAR", m -> m,
        "VIP", m -> Math.round(m * 0.85),
        "MAYORISTA", m -> Math.round(m * 0.75)
);
// Respaldo seguro a ESTANDAR si llega una categoría desconocida
long trasEstrategia = estrategias.getOrDefault("VIP", estrategias.get("ESTANDAR")).apply(1495L);
System.out.println("Strategy VIP sobre 1495: " + trasEstrategia);
```

```bash
java DemoPatronesAurora
```

```salida
Strategy VIP sobre 1495: 1271
```

#### Comprueba que funciona

1. Comprueba el cálculo real `1495 * 0.85 = 1270.75` redondeado a `1271`.
2. Prueba cambiar `"VIP"` por `"MAYORISTA"` y confirma `1121`.
3. **Rompe y comprueba · 2 min:** pasa `"PLATINO"` al `getOrDefault` y observa que el cálculo aplica la tarifa `"ESTANDAR"` (`1495`) en lugar de fallar con `NullPointerException`.

---

### Tema 3: Decorator componible para auditoría, reintentos y métricas sin herencia rígida · Experto · 65 min

#### Explicación

¿Qué haces cuando un cotizador necesita a veces auditoría de logs, otras veces redondeo a decenas de centavos y otras veces reintentos? Si intentas resolverlo con herencia (`CotizadorConAuditoriaYRedondeo extends CotizadorConRedondeo`), acabas con una explosión combinatoria de subclases rígidas.

El patrón **Decorator** usa composición: cada decorador **implementa la misma interfaz** que el objeto base (`CotizadorPrecio`), guarda una referencia al `CotizadorPrecio` interno que envuelve, ejecuta su lógica adicional antes o después y delega en el interno. Así puedes apilar capas en el orden que quieras en tiempo de ejecución.

#### Ejemplos

```animacion
j12-decorator
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Call["cadena.calcularConIva(1271)"] --> Aud["CotizadorConAuditoria"]
  Aud -->|"Delega"| Red["CotizadorConRedondeo (1271 -> 1270)"]
  Red -->|"Delega"| Base["CotizadorBase"]
```

**Composición real en `DemoPatronesAurora.java`:**

```java
CotizadorPrecio cadena = new CotizadorConAuditoria(new CotizadorConRedondeo(CotizadorPrecio.base()));
System.out.println("Decorator con IVA: " + cadena.calcularConIva(trasEstrategia));
```

```bash
java DemoPatronesAurora
```

```salida
[AUDITORIA] entrada=1271 -> salida=1270
Decorator con IVA: 1511
```

#### Comprueba que funciona

1. Verifica que `1271` pasa por `CotizadorConRedondeo` (`1270`), luego imprime `[AUDITORIA] entrada=1271 -> salida=1270`, y finalmente `calcularConIva` calcula `round(1270 * 1.19) = 1511`.
2. Cambia el orden envolviendo `new CotizadorConRedondeo(new CotizadorConAuditoria(...))` y observa cómo ahora el log ocurre antes del redondeo (`entrada=1271 -> salida=1271`).
3. **Rompe y comprueba · 2 min:** pasa `null` al constructor de `CotizadorConRedondeo` sin validar y comprueba el `NullPointerException` al delegar; añade `Objects.requireNonNull(interno)` para hacerlo explícito.

---

### Tema 4: Minimizar la superficie pública: encapsulación package-private y contratos estables · Experto · 60 min

#### Explicación

Cada clase, constructor o método marcado como `public` se convierte en parte del contrato que otros equipos o módulos pueden invocar —y que después te costará muchísimo cambiar sin romper nada. El principio de diseño profesional es **minimizar la superficie pública**.

En lugar de exponer `public class CotizadorBase`, declárala sin `public` (*package-private*) y expón una fábrica estática en la interfaz pública (`CotizadorPrecio.base()`). Tus clientes solo conocen el contrato `CotizadorPrecio`; mañana puedes reemplazar `CotizadorBase` o añadir caché interna sin tocar ningún código consumidor.

#### Ejemplos

```animacion
j12-superficie-publica
```

```java
// Contrato común compartido entre el componente base y sus decoradores
public interface CotizadorPrecio {
    long calcular(long montoCentavos);

    // Fábrica estática para entregar el cotizador base sin exponer la implementación
    static CotizadorPrecio base() {
        return new CotizadorBase();
    }
}

static final class CotizadorBase implements CotizadorPrecio {
    @Override
    public long calcular(long montoCentavos) {
        return montoCentavos;
    }
}
```

```bash
javac DemoPatronesAurora.java && java DemoPatronesAurora
```

```salida
Decorator con IVA: 1511
```

#### Comprueba que funciona

1. **Rompe y comprueba · 5 min:** crea estos tres archivos en una carpeta aparte, compila con `javac -d out Cliente.java com/aurora/interno/*.java` y ejecuta `java -cp out Cliente` (imprime `1270`). Luego cambia en `Cliente` la expresión `CotizadorPrecio.base()` por `new com.aurora.interno.CotizadorBase()` y vuelve a compilar: `javac` responde `CotizadorBase is not public in com.aurora.interno; cannot be accessed from outside package`.

```java
// com/aurora/interno/CotizadorPrecio.java
package com.aurora.interno;

public interface CotizadorPrecio {
    long calcular(long montoCentavos);

    static CotizadorPrecio base() {
        return new CotizadorBase();
    }
}
```

```java
// com/aurora/interno/CotizadorBase.java
package com.aurora.interno;

final class CotizadorBase implements CotizadorPrecio {
    @Override
    public long calcular(long montoCentavos) {
        return montoCentavos;
    }
}
```

```java
// Cliente.java
import com.aurora.interno.CotizadorPrecio;

public class Cliente {
    public static void main(String[] args) {
        System.out.println(CotizadorPrecio.base().calcular(1270L));
    }
}
```

---

### Tema 5: Evolucionar APIs sin romper clientes: default methods y @Deprecated(since, forRemoval) · Experto · 65 min

#### Explicación

Si publicas una interfaz `CotizadorPrecio` y semanas después añades un método abstracto nuevo (`long calcularConIva(long montoCentavos);`), **todas** las implementaciones existentes en otros módulos y en tests dejan de compilar inmediatamente.

Para evolucionar APIs manteniendo compatibilidad binaria y de compilación:
1. Añade nuevos métodos como **`default`** apoyándose en los métodos ya existentes de la interfaz.
2. Cuando un método viejo deba retirarse (`calcularPesos` en `double`, inseguro frente a centavos), márcalo primero con **`@Deprecated(since = "2.0", forRemoval = true)`** para avisar al compilador y a tus consumidores antes de eliminarlo en la siguiente versión mayor (SemVer).

#### Ejemplos

```animacion
j12-evolucion-api
```

[Laboratorio visual interactivo: Compatibilidad de APIs y evolución segura](/visuals/temas/java/modulo-21-compatibilidad.html)

**Archivo completo en `Red de seguridad` — `DemoPatronesAurora.java`:**

<details>
<summary>Red de seguridad: comparar con el archivo completo — DemoPatronesAurora.java</summary>

```java
import java.util.Map;
import java.util.function.UnaryOperator;

public class DemoPatronesAurora {

    // 1. Builder fluido validando invariantes en build()
    public static final class ConfiguracionEnvio {
        private final String destino;
        private final int timeoutMs;
        private final int reintentos;

        private ConfiguracionEnvio(Builder b) {
            this.destino = b.destino;
            this.timeoutMs = b.timeoutMs;
            this.reintentos = b.reintentos;
        }

        public static Builder builder(String destino) {
            return new Builder(destino);
        }

        public static final class Builder {
            private final String destino;
            private int timeoutMs = 1500;
            private int reintentos = 2;

            private Builder(String destino) {
                this.destino = destino;
            }

            public Builder timeoutMs(int timeoutMs) {
                this.timeoutMs = timeoutMs;
                return this;
            }

            public Builder reintentos(int reintentos) {
                this.reintentos = reintentos;
                return this;
            }

            public ConfiguracionEnvio build() {
                if (destino == null || destino.isBlank()) {
                    throw new IllegalStateException("El destino es obligatorio");
                }
                if (timeoutMs <= 0) {
                    throw new IllegalStateException("timeoutMs debe ser > 0, recibido=" + timeoutMs);
                }
                if (reintentos < 0 || reintentos > 5) {
                    throw new IllegalStateException("reintentos debe estar entre 0 y 5, recibido=" + reintentos);
                }
                return new ConfiguracionEnvio(this);
            }
        }

        @Override
        public String toString() {
            return "ConfiguracionEnvio[destino=" + destino + ", timeoutMs=" + timeoutMs + ", reintentos=" + reintentos + "]";
        }
    }

    // 2 y 3. Interfaz evolutiva + Decorators + implementación package-private detrás de fábrica
    public interface CotizadorPrecio {
        long calcular(long montoCentavos);

        @Deprecated(since = "2.0", forRemoval = true)
        default double calcularPesos(long montoCentavos) {
            return calcular(montoCentavos) / 100.0;
        }

        default long calcularConIva(long montoCentavos) {
            long base = calcular(montoCentavos);
            return Math.round(base * 1.19);
        }

        static CotizadorPrecio base() {
            return new CotizadorBase();
        }
    }

    static final class CotizadorBase implements CotizadorPrecio {
        @Override
        public long calcular(long montoCentavos) {
            return montoCentavos;
        }
    }

    static final class CotizadorConRedondeo implements CotizadorPrecio {
        private final CotizadorPrecio interno;

        CotizadorConRedondeo(CotizadorPrecio interno) {
            this.interno = interno;
        }

        @Override
        public long calcular(long montoCentavos) {
            long subtotal = interno.calcular(montoCentavos);
            return ((subtotal + 5) / 10) * 10;
        }
    }

    static final class CotizadorConAuditoria implements CotizadorPrecio {
        private final CotizadorPrecio interno;

        CotizadorConAuditoria(CotizadorPrecio interno) {
            this.interno = interno;
        }

        @Override
        public long calcular(long montoCentavos) {
            long total = interno.calcular(montoCentavos);
            System.out.println("[AUDITORIA] entrada=" + montoCentavos + " -> salida=" + total);
            return total;
        }
    }

    public static void main(String[] args) {
        try {
            ConfiguracionEnvio.builder("Bogotá").timeoutMs(-100).build();
        } catch (IllegalStateException e) {
            System.out.println("Invariante rechazada en build(): " + e.getMessage());
        }

        ConfiguracionEnvio cfg = ConfiguracionEnvio.builder("Bogotá")
                .timeoutMs(800)
                .reintentos(3)
                .build();
        System.out.println("Builder válido: " + cfg);

        // Strategy + Factory con Map inmutable
        Map<String, UnaryOperator<Long>> estrategias = Map.of(
                "ESTANDAR", m -> m,
                "VIP", m -> Math.round(m * 0.85),
                "MAYORISTA", m -> Math.round(m * 0.75)
        );
        long trasEstrategia = estrategias.getOrDefault("VIP", estrategias.get("ESTANDAR")).apply(1495L);
        System.out.println("Strategy VIP sobre 1495: " + trasEstrategia);

        CotizadorPrecio cadena = new CotizadorConAuditoria(new CotizadorConRedondeo(CotizadorPrecio.base()));
        System.out.println("Decorator con IVA: " + cadena.calcularConIva(trasEstrategia));
    }
}
```

</details>

```bash
javac -Xlint:deprecation DemoPatronesAurora.java && java DemoPatronesAurora
```

```salida
Invariante rechazada en build(): timeoutMs debe ser > 0, recibido=-100
Builder válido: ConfiguracionEnvio[destino=Bogotá, timeoutMs=800, reintentos=3]
Strategy VIP sobre 1495: 1271
[AUDITORIA] entrada=1271 -> salida=1270
Decorator con IVA: 1511
```

#### Comprueba que funciona

1. Invoca `cadena.calcularPesos(1000L)` desde `main` y verifica la advertencia `[removal] calcularPesos(long) in CotizadorPrecio has been deprecated and marked for removal`.
2. **Rompe y comprueba · 2 min:** quita la palabra `default` delante de `calcularConIva(...)` en `CotizadorPrecio`, intenta compilar y observa cómo fallan `CotizadorBase`, `CotizadorConRedondeo` y `CotizadorConAuditoria` al instante. Restaura `default`.

---

### Tema 6: Anotaciones propias y reflexión · Experto · 45 min

#### Explicación

Una **anotación** es una etiqueta sobre tu código (`@Override`, `@Test`). Sola no hace nada: alguien tiene que leerla. La **reflexión** permite a un programa inspeccionar sus clases mientras corre. Juntas son la base de Spring, JPA y JUnit.

`@Retention(RUNTIME)` conserva la etiqueta en ejecución y `@Target` limita dónde puede ponerse. La reflexión es potente pero más lenta y el compilador no la revisa: úsala en piezas de infraestructura, no en la lógica diaria.

#### Ejemplos

```animacion
jx-anotaciones
```

`Reporte.java`

```java
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.lang.annotation.ElementType;

public class Reporte {
    @Retention(RetentionPolicy.RUNTIME)     // visible mientras corre el programa
    @Target(ElementType.RECORD_COMPONENT)
    @interface Columna { String value(); }

    record Producto(@Columna("Nombre") String nombre, @Columna("Precio") int precio, String interno) {}

    public static void main(String[] args) throws Exception {
        var fila = new Producto("Caja", 1200, "no mostrar");
        for (var campo : Producto.class.getRecordComponents()) {
            var columna = campo.getAnnotation(Columna.class);
            if (columna != null) {
                System.out.println(columna.value() + ": " + campo.getAccessor().invoke(fila));
            }
        }
    }
}
```

```bash
java Reporte.java
```

```salida
Nombre: Caja
Precio: 1200
```

#### Comprueba que funciona

1. El campo `interno` no aparece porque no lleva `@Columna`.
2. **Rompe y comprueba · 3 min:** cambia `RetentionPolicy.RUNTIME` por `CLASS`: no imprime nada, la etiqueta ya no existe al ejecutar.

**Si no ves eso:** `@Target` debe incluir el lugar donde pusiste la anotación.

## Taller 12: Motor de precios extensible con patrones modernos

**Objetivo:** compilar y ejecutar en OpenJDK 25 el motor de patrones `DemoPatronesAurora` validando invariantes en `Builder`, selección funcional con `Map` y composición en cadena de `Decorator` con evolución compatible de interfaces.

```bash
javac DemoPatronesAurora.java && java DemoPatronesAurora
```

```salida
Invariante rechazada en build(): timeoutMs debe ser > 0, recibido=-100
Builder válido: ConfiguracionEnvio[destino=Bogotá, timeoutMs=800, reintentos=3]
Strategy VIP sobre 1495: 1271
[AUDITORIA] entrada=1271 -> salida=1270
Decorator con IVA: 1511
```

**Para ir más allá:** revisa *Effective Java* (ítems sobre Builder, encapsulación y diseño de interfaces para evolución) y la documentación oficial de `@Deprecated` en [OpenJDK 25 Javadoc](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Deprecated.html).

## Autoevaluación del capítulo

```practica
id: jv12-builder
pregunta: ¿Qué patrón construye un objeto paso a paso y valida sus invariantes en build()?
texto: Builder
pista: Su nombre es literal: "constructor".
paso: Un constructor con muchos parámetros es ilegible y fácil de equivocar.
paso: El patrón Builder arma por pasos y valida todo junto en build().
```

```practica
id: jv12-deprecated
pregunta: Para marcar un método que se eliminará en el futuro sin romper a los clientes de hoy, ¿qué anotación usas?
opciones:
- @Override
- [x] @Deprecated(since, forRemoval = true)
- @FunctionalInterface
- @SafeVarargs
pista: Avisa que está obsoleto y cuándo se irá.
paso: @Deprecated marca el método como obsoleto.
paso: forRemoval = true avisa que se eliminará, dando tiempo a migrar.
```
