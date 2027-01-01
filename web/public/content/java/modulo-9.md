# Módulo 9: Mapeo objeto-relacional con JPA e Hibernate

**Al terminar podrás** guardar objetos en tablas sin escribir cada SQL a mano y detectar cuándo se hacen consultas de más.

**Vienes de:** [Módulo 8: Persistencia SQL directa con JDBC y transacciones ACID](/curso/java/8).

**Sigues con:** [Módulo 10: Concurrencia moderna: hilos, sincronización y Virtual Threads](/curso/java/10).

## Aprende construyendo

### Tema 1: Entidades @Entity, @Id y por qué JPA no usa record para entidades mutables · Integración · 65 min

#### Explicación

En el capítulo 8 escribiste el SQL a mano. Con muchas tablas se vuelve repetitivo. **JPA** es el estándar de Java para convertir objetos en filas y filas en objetos; **Hibernate** es la librería que lo hace.

Una clase marcada con **`@Entity`** representa una tabla, y **`@Id`** marca el dato que identifica cada fila.

Una entidad **no puede ser un `record`**, porque Hibernate necesita crearla vacía (constructor sin datos) y cambiar sus valores después. Los `record` sirven para copias de solo lectura (tema 5), llamadas **DTO**: objetos que solo transportan datos.

#### Ejemplos

**El proyecto:** usa el `tienda-datos` del módulo 8, con este `build.gradle.kts` (suma Hibernate y la tarea `runJpa`):

```kotlin
plugins {
    application
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("com.h2database:h2:2.5.252")
    implementation("org.hibernate.orm:hibernate-core:7.4.15.Final")
}

java {
    toolchain { languageVersion = JavaLanguageVersion.of(25) }
}

// Tarea propia: ejecuta la demo con `gradle runJpa`
tasks.register<JavaExec>("runJpa") {
    // Ejecuta con el mismo JDK 25 que compila, aunque Gradle use otro
    javaLauncher = javaToolchains.launcherFor(java.toolchain)
    classpath = sourceSets["main"].runtimeClasspath
    mainClass = "com.aurora.jpa.DemoJpaTienda"
}
```

Los cuatro archivos `.java` van en `src/main/java/com/aurora/jpa/` y `persistence.xml` en `src/main/resources/META-INF/`. `CategoriaEntity.java` y `DemoJpaTienda.java` están en la «Red de seguridad» de los temas 3 y 4; cópialos antes de ejecutar.

`ResumenProductoDto.java` es el `record` que usa la consulta del tema 5:

```java
package com.aurora.jpa;

// Solo los campos que la pantalla necesita: no es una entidad
public record ResumenProductoDto(String sku, String nombre, String categoria, long precioCentavos) {
}
```

```animacion
j09-jpa-entity
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  ClassEntity["Clase @Entity (mutable, constructor vacío, no final)"] -->|"Mapea tabla y relaciones"| Hib["Hibernate 7 + persistence.xml"]
  Hib -->|"DDL + SQL en H2"| DB["Tablas categorias y productos_jpa"]
  RecDto["record ResumenProductoDto (inmutable)"] -->|"Solo proyección SELECT new"| Read["Lectura rápida de catálogo"]
```

[Laboratorio visual interactivo: Cómo mapea JPA / Hibernate por dentro](/visuals/temas/java/modulo-16-jpa.html)

**Archivos — `persistence.xml` y `ProductoEntity.java`:**

```xml
<persistence xmlns="https://jakarta.ee/xml/ns/persistence"
             xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
             xsi:schemaLocation="https://jakarta.ee/xml/ns/persistence https://jakarta.ee/xml/ns/persistence/persistence_3_1.xsd"
             version="3.1">
    <!-- RESOURCE_LOCAL delega control explícito de transacciones a EntityTransaction -->
    <persistence-unit name="aurora-pu" transaction-type="RESOURCE_LOCAL">
        <provider>org.hibernate.jpa.HibernatePersistenceProvider</provider>
        <class>com.aurora.jpa.CategoriaEntity</class>
        <class>com.aurora.jpa.ProductoEntity</class>
        <properties>
            <property name="jakarta.persistence.jdbc.driver" value="org.h2.Driver"/>
            <!-- DB_CLOSE_DELAY=-1 conserva datos en memoria entre múltiples EntityManager -->
            <property name="jakarta.persistence.jdbc.url" value="jdbc:h2:mem:aurora_jpa;DB_CLOSE_DELAY=-1"/>
            <property name="jakarta.persistence.jdbc.user" value="sa"/>
            <property name="jakarta.persistence.jdbc.password" value=""/>
            <!-- create-drop recrea esquema limpio por ejecución en entorno de laboratorio -->
            <property name="hibernate.hbm2ddl.auto" value="create-drop"/>
            <property name="hibernate.show_sql" value="false"/>
            <!-- Habilita conteo de consultas preparadas para auditar problemas N+1 -->
            <property name="hibernate.generate_statistics" value="true"/>
        </properties>
    </persistence-unit>
</persistence>
```

<details>
<summary>Red de seguridad: comparar con el archivo completo — ProductoEntity.java</summary>

```java
package com.aurora.jpa;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "productos_jpa")
public class ProductoEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String sku;

    @Column(nullable = false)
    private String nombre;

    @Column(nullable = false)
    private long precioCentavos;

    // LAZY evita traer la categoría en cada SELECT cuando solo consultas productos
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id")
    private CategoriaEntity categoria;

    // Constructor sin argumentos exigido por Hibernate para instanciar proxies por reflexión
    protected ProductoEntity() {
    }

    public ProductoEntity(String sku, String nombre, long precioCentavos) {
        this.sku = sku;
        this.nombre = nombre;
        this.precioCentavos = precioCentavos;
    }

    void asignarCategoria(CategoriaEntity categoria) {
        this.categoria = categoria;
    }

    public void actualizarPrecio(long nuevoPrecioCentavos) {
        this.precioCentavos = nuevoPrecioCentavos;
    }

    public Long getId() {
        return id;
    }

    public String getSku() {
        return sku;
    }

    public String getNombre() {
        return nombre;
    }

    public long getPrecioCentavos() {
        return precioCentavos;
    }

    public CategoriaEntity getCategoria() {
        return categoria;
    }
}
```

**Nombres que aparecen aquí por primera vez:**

- `@GeneratedValue`: la base de datos pone ese número sola.

</details>

```bash
gradle runJpa
```

```salida
INFO: HHH000001: Hibernate ORM core version 7.4.15.Final
INFO: HHH10001005: Database info: Database JDBC URL [jdbc:h2:mem:aurora_jpa;DB_CLOSE_DELAY=-1]
```

#### Comprueba que funciona

1. Añade `org.hibernate.orm:hibernate-core:7.4.15.Final` en `build.gradle.kts` y coloca `persistence.xml` en `src/main/resources/META-INF/`.
2. Ejecuta `gradle runJpa` y verifica en consola que Hibernate 7 detecta `H2Dialect` y arranca `aurora-pu`.
3. **Rompe y comprueba · 2 min:** elimina el constructor vacío `protected ProductoEntity()`, ejecuta `gradle runJpa` y observa `InstantiationException: No default constructor for entity` antes de restaurarlo.

---

### Tema 2: Ciclo de vida del EntityManager: Transient, Managed, Detached y Removed · Integración · 65 min

#### Explicación

El **`EntityManager`** es el objeto con el que guardas y buscas. Para él, cada entidad está en uno de cuatro estados:

| Estado | Qué significa |
|---|---|
| *Transient* | recién creada con `new`; la base no la conoce |
| *Managed* | la vigila: sus cambios se guardan solos al hacer `commit()` |
| *Detached* | el `EntityManager` se cerró; ya no la vigila |
| *Removed* | marcada para borrar en el próximo `commit()` |

Guardar cambios sin pedirlo se llama *dirty checking*: Hibernate compara cómo estaba con cómo quedó.

#### Ejemplos

```animacion
j09-jpa-ciclo-vida
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Trans["Transient (new)"] -->|"em.persist()"| Man["Managed (dirty checking activo)"]
  Man -->|"em.close() / clear()"| Det["Detached (fuera de sesión)"]
  Det -->|"em.merge()"| Man
  Man -->|"em.remove()"| Rem["Removed (DELETE en commit)"]
```

**Fragmento de *dirty checking* verificado en `DemoJpaTienda.java`:**

```java
try (EntityManager em = emf.createEntityManager()) {
    em.getTransaction().begin();
    CategoriaEntity bebidas = new CategoriaEntity("Bebidas");
    ProductoEntity cafe = new ProductoEntity("CAF-001", "Café de Origen", 1490L);
    bebidas.agregarProducto(cafe);
    em.persist(bebidas);

    // Dirty checking automático sobre entidad Managed (sin llamar merge)
    cafe.actualizarPrecio(1550L);
    em.getTransaction().commit();
}
```

```bash
gradle runJpa
```

```salida
Proyección DTO -> [ResumenProductoDto[sku=CAF-001, nombre=Café de Origen, categoria=Bebidas, precioCentavos=1550], ...], SQL=1
```

#### Comprueba que funciona

1. Verifica que no hizo falta llamar a `em.merge(cafe)`.
2. **Rompe y comprueba · 2 min:** mueve `cafe.actualizarPrecio(1550L);` a la línea siguiente de `em.getTransaction().commit();` (dentro del mismo `try`), ejecuta `gradle runJpa` y comprueba que el precio almacenado sigue en `1490`. Devuélvelo antes del `commit()`.

---

### Tema 3: Relaciones @ManyToOne y @OneToMany con FetchType.LAZY por defecto · Integración · 65 min

#### Explicación

Una categoría tiene muchos productos (`@OneToMany`) y cada producto pertenece a una categoría (`@ManyToOne`).

Hay que decidir cuándo se traen los datos relacionados:

- **`LAZY`** (perezoso): solo cuando los pides. Es lo habitual en `@OneToMany`.
- **`EAGER`**: siempre, aunque no los uses. Es lo que trae `@ManyToOne` si no dices nada.

Escribe `@ManyToOne(fetch = FetchType.LAZY)` para no cargar de más.

Si la relación se ve desde los dos lados, actualiza los dos con un método como `categoria.agregarProducto(p)`. El que se guarda en la tabla es el lado del producto, que tiene la columna `categoria_id`.

#### Ejemplos

```animacion
j09-jpa-lazy
```

**Archivo completo en `Red de seguridad` — `CategoriaEntity.java`:**

<details>
<summary>Red de seguridad: comparar con el archivo completo — CategoriaEntity.java</summary>

```java
package com.aurora.jpa;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "categorias")
public class CategoriaEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String nombre;

    // mappedBy delega la FK a ProductoEntity; LAZY evita cargar toda la lista por defecto
    @OneToMany(mappedBy = "categoria", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    private List<ProductoEntity> productos = new ArrayList<>();

    // Requerido por el proveedor JPA para materializar entidades desde ResultSet
    protected CategoriaEntity() {
    }

    public CategoriaEntity(String nombre) {
        this.nombre = nombre;
    }

    // Mantiene sincronizados ambos lados de la relación en memoria antes del flush
    public void agregarProducto(ProductoEntity producto) {
        productos.add(producto);
        producto.asignarCategoria(this);
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public List<ProductoEntity> getProductos() {
        return productos;
    }
}
```

</details>

```bash
gradle runJpa
```

```salida
N+1 sin JOIN FETCH -> categorías=3, productos=4, sentencias SQL=4
```

#### Comprueba que funciona

1. Comprueba que `agregarProducto` asigna ambos extremos antes de `em.persist(bebidas)`.
2. **Rompe y comprueba · 2 min:** en `DemoJpaTienda.java`, intenta leer `categorias.getFirst().getProductos().size()` *después* de cerrar `EntityManager` sobre una lista cargada sin `JOIN FETCH` y observa `LazyInitializationException`.

---

### Tema 4: El problema N+1 en SQL real y su solución con JOIN FETCH · Integración · 70 min

#### Explicación

Con carga perezosa aparece este problema: pides 3 categorías (1 consulta) y en un bucle pides los productos de cada una (3 consultas más). Son 4. Con 500 categorías serían 501. Se llama **problema N+1**.

Se resuelve pidiendo todo junto en esa consulta:

`SELECT DISTINCT c FROM CategoriaEntity c JOIN FETCH c.productos`

Así sale en **una sola** consulta. La propiedad `hibernate.generate_statistics=true` permite contarlas.

#### Ejemplos

```animacion
j09-jpa-n-mas-1
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Bad["SELECT c FROM CategoriaEntity c"] -->|"1 + 3 queries LAZY"| Sql4["4 sentencias SQL en H2"]
  Good["SELECT DISTINCT c FROM CategoriaEntity c JOIN FETCH c.productos"] -->|"1 único JOIN"| Sql1["1 sentencia SQL en H2"]
```

**Medición real antes y después en `DemoJpaTienda.java`:**

```java
// 1) Sin JOIN FETCH -> 1 query de categorías + 3 queries lazy = 4
List<CategoriaEntity> categorias = em.createQuery("SELECT c FROM CategoriaEntity c", CategoriaEntity.class).getResultList();
for (CategoriaEntity cat : categorias) {
    totalProductos += cat.getProductos().size();
}

// 2) Con JOIN FETCH -> 1 única sentencia SQL
List<CategoriaEntity> optimizadas = em.createQuery(
        "SELECT DISTINCT c FROM CategoriaEntity c JOIN FETCH c.productos",
        CategoriaEntity.class
).getResultList();
```

```bash
gradle runJpa
```

```salida
N+1 sin JOIN FETCH -> categorías=3, productos=4, sentencias SQL=4
Con JOIN FETCH -> categorías=3, productos=4, sentencias SQL=1
```

#### Comprueba que funciona

1. Ejecuta `gradle runJpa` y compara las métricas impresas por Hibernate `Statistics`.
2. **Rompe y comprueba · 2 min:** añade una cuarta categoría (`Snacks`) con un producto en `DemoJpaTienda.java`, ejecuta `gradle runJpa` y comprueba que el método sin `JOIN FETCH` sube automáticamente a `sentencias SQL=5` mientras `JOIN FETCH` permanece en `1`.

---

### Tema 5: Consultas JPQL y proyecciones a record DTO para lecturas eficientes · Integración · 60 min

#### Explicación

**JPQL** es un lenguaje parecido a SQL que habla de clases y atributos en lugar de tablas y columnas.

Para una lista que solo se va a mostrar no hacen falta entidades completas. Pides solo las columnas necesarias y las recibes en un `record`:

`SELECT new com.aurora.jpa.ResumenProductoDto(...)`

Es más ligero, porque Hibernate no tiene que vigilar esos objetos.

#### Ejemplos

```animacion
j09-jpa-jpql-dto
```

**Archivo completo en `Red de seguridad` — `DemoJpaTienda.java`:**

<details>
<summary>Red de seguridad: comparar con el archivo completo — DemoJpaTienda.java</summary>

```java
package com.aurora.jpa;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.Persistence;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;

import java.util.List;

public class DemoJpaTienda {
    public static void main(String[] args) {
        try (EntityManagerFactory emf = Persistence.createEntityManagerFactory("aurora-pu")) {
            Statistics stats = emf.unwrap(SessionFactory.class).getStatistics();

            try (EntityManager em = emf.createEntityManager()) {
                em.getTransaction().begin();

                CategoriaEntity bebidas = new CategoriaEntity("Bebidas");
                ProductoEntity cafe = new ProductoEntity("CAF-001", "Café de Origen", 1490L);
                bebidas.agregarProducto(cafe);
                bebidas.agregarProducto(new ProductoEntity("TEE-003", "Té Matcha", 1120L));

                CategoriaEntity panaderia = new CategoriaEntity("Panadería");
                panaderia.agregarProducto(new ProductoEntity("PAN-002", "Pan de Masa Madre", 850L));

                CategoriaEntity postres = new CategoriaEntity("Postres");
                postres.agregarProducto(new ProductoEntity("POS-004", "Galleta Avena", 450L));

                em.persist(bebidas);
                em.persist(panaderia);
                em.persist(postres);

                // Dirty checking automático sobre entidad Managed (sin llamar merge)
                cafe.actualizarPrecio(1550L);
                em.getTransaction().commit();
            }

            try (EntityManager em = emf.createEntityManager()) {
                stats.clear();
                List<CategoriaEntity> categorias = em.createQuery("SELECT c FROM CategoriaEntity c", CategoriaEntity.class)
                        .getResultList();
                int totalProductos = 0;
                for (CategoriaEntity cat : categorias) {
                    totalProductos += cat.getProductos().size();
                }
                System.out.println("N+1 sin JOIN FETCH -> categorías=" + categorias.size()
                        + ", productos=" + totalProductos
                        + ", sentencias SQL=" + stats.getPrepareStatementCount());
            }

            try (EntityManager em = emf.createEntityManager()) {
                stats.clear();
                List<CategoriaEntity> categorias = em.createQuery(
                        "SELECT DISTINCT c FROM CategoriaEntity c JOIN FETCH c.productos",
                        CategoriaEntity.class
                ).getResultList();
                int totalProductos = 0;
                for (CategoriaEntity cat : categorias) {
                    totalProductos += cat.getProductos().size();
                }
                System.out.println("Con JOIN FETCH -> categorías=" + categorias.size()
                        + ", productos=" + totalProductos
                        + ", sentencias SQL=" + stats.getPrepareStatementCount());

                stats.clear();
                List<ResumenProductoDto> catalogoDto = em.createQuery(
                        """
                        SELECT new com.aurora.jpa.ResumenProductoDto(p.sku, p.nombre, p.categoria.nombre, p.precioCentavos)
                        FROM ProductoEntity p
                        ORDER BY p.sku
                        """,
                        ResumenProductoDto.class
                ).getResultList();
                System.out.println("Proyección DTO -> " + catalogoDto + ", SQL=" + stats.getPrepareStatementCount());
            }
        }
    }
}
```

</details>

```bash
gradle runJpa
```

```salida
Proyección DTO -> [ResumenProductoDto[sku=CAF-001, nombre=Café de Origen, categoria=Bebidas, precioCentavos=1550], ResumenProductoDto[sku=PAN-002, nombre=Pan de Masa Madre, categoria=Panadería, precioCentavos=850], ResumenProductoDto[sku=POS-004, nombre=Galleta Avena, categoria=Postres, precioCentavos=450], ResumenProductoDto[sku=TEE-003, nombre=Té Matcha, categoria=Bebidas, precioCentavos=1120]], SQL=1
```

#### Comprueba que funciona

1. Observa cómo la proyección `SELECT new ...` retorna directamente `List<ResumenProductoDto>` en `SQL=1`.
2. **Rompe y comprueba · 2 min:** intercambia `p.categoria.nombre` y `p.precioCentavos` dentro de `SELECT new com.aurora.jpa.ResumenProductoDto(...)`, o quita un campo del constructor, y observa cómo Hibernate falla de inmediato indicando que no coincide la firma del constructor del DTO.

---

## Taller 9: Catálogo JPA en Hibernate + H2 sin N+1

**Objetivo:** ejecutar de extremo a extremo el módulo JPA/Hibernate 7 real contra H2 verificando el *dirty checking*, la detección estadística del problema N+1 (`4` sentencias), su corrección a `1` sentencia con `JOIN FETCH` y la proyección hacia `record` DTO.

1. Compila y ejecuta `DemoJpaTienda`:

```bash
gradle runJpa
```

2. Verifica las métricas reales de salida:

```salida
N+1 sin JOIN FETCH -> categorías=3, productos=4, sentencias SQL=4
Con JOIN FETCH -> categorías=3, productos=4, sentencias SQL=1
Proyección DTO -> [ResumenProductoDto[sku=CAF-001, nombre=Café de Origen, categoria=Bebidas, precioCentavos=1550], ResumenProductoDto[sku=PAN-002, nombre=Pan de Masa Madre, categoria=Panadería, precioCentavos=850], ResumenProductoDto[sku=POS-004, nombre=Galleta Avena, categoria=Postres, precioCentavos=450], ResumenProductoDto[sku=TEE-003, nombre=Té Matcha, categoria=Bebidas, precioCentavos=1120]], SQL=1

BUILD SUCCESSFUL
```

**Para ir más allá:** consulta la especificación oficial de [Jakarta Persistence 3.1](https://jakarta.ee/specifications/persistence/3.1/) y la guía de [Hibernate ORM User Guide](https://hibernate.org/orm/documentation/).

## Autoevaluación del capítulo

```practica
id: jv9-n1
pregunta: ¿Cómo se resuelve el problema N+1 de consultas en JPA?
texto: JOIN FETCH
texto: fetch join
texto: EntityGraph
texto: @EntityGraph
pista: Trae el padre y sus hijos en una sola consulta.
paso: El N+1 hace 1 consulta del padre y N de los hijos (una por cada uno).
paso: JOIN FETCH trae todo en una sola consulta.
```

```practica
id: jv9-lazy
pregunta: En JPA, ¿cuál es el FetchType por defecto de una relación @OneToMany?
texto: LAZY
pista: No carga la colección hasta que se usa.
paso: @ManyToOne es EAGER por defecto.
paso: @OneToMany es LAZY por defecto: la colección se carga al accederla.
```
