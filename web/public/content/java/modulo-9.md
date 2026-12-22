# Módulo 9: Mapeo objeto-relacional con JPA e Hibernate

**Objetivo:** comprender cómo **Jakarta Persistence (JPA)** e **Hibernate 7** mapean tablas SQL a grafos de objetos en **Java 25** sobre H2 real, distinguiendo cuándo usar clases `@Entity` mutables frente a `record` DTO, dominando el ciclo de vida del `EntityManager`, la carga perezosa `LAZY` y la eliminación real del **problema N+1** con `JOIN FETCH`.

**Vienes de:** [Módulo 8: Persistencia SQL directa con JDBC y transacciones ACID](/curso/java/8).

**Sigues con:** [Módulo 10: Concurrencia moderna: hilos, sincronización y Virtual Threads](/curso/java/10).

## Aprende construyendo

### Tema 1: Entidades @Entity, @Id y por qué JPA no usa record para entidades mutables · Integración · 65 min

#### Explicación

Escribir SQL a mano con JDBC da control absoluto, pero en aplicaciones empresariales con decenas de tablas mantener docenas de DAOs y `ResultSet` se vuelve repetitivo. **JPA** es la especificación estándar de Java (`jakarta.persistence.*`) e **Hibernate** es su motor más usado: traduce clases anotadas con `@Entity` a tablas SQL y viceversa.

Una trampa frecuente al llegar con Java moderno es intentar anotar un `record` con `@Entity`. **JPA prohíbe `record` como `@Entity`**: Hibernate necesita instanciar la clase vía un **constructor sin argumentos** (`protected ProductoEntity() {}`), crear *proxies* dinámicos para carga perezosa (*lazy loading*, lo que exige clases no `final`) y mutar atributos tras leerlos de la base de datos. Reserva `record` exclusivamente para **DTOs de solo lectura** (como verás en el Tema 5).

#### Ejemplos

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

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `@Entity` + `@Id` + `@GeneratedValue` | Identifica la clase como entidad persistente y declara su clave primaria | Hibernate ignora la clase o falla indicando `No identifier specified` |
| `protected ProductoEntity() {}` | Permite a Hibernate crear la entidad por reflexión al leer filas SQL | Lanza `InstantiationException` al hidratar resultados desde la BD |
| `META-INF/persistence.xml` | Declara el proveedor (`HibernatePersistenceProvider`), JDBC URL y clases | `Persistence.createEntityManagerFactory("aurora-pu")` no encuentra unidad |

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

</details>

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home gradle runJpa
```

```salida
INFO: HHH000001: Hibernate ORM core version 7.4.15.Final
INFO: HHH10001005: Database info: Database JDBC URL [jdbc:h2:mem:aurora_jpa;DB_CLOSE_DELAY=-1]
```

#### Comprueba que funciona

1. Añade `org.hibernate.orm:hibernate-core:7.4.15.Final` en `build.gradle.kts` y coloca `persistence.xml` en `src/main/resources/META-INF/`.
2. Ejecuta `gradle runJpa` y verifica en consola que Hibernate 7 detecta `H2Dialect` y arranca `aurora-pu`.
3. **Rompe y comprueba · 2 min:** cambia `ProductoEntity` a `public final class ProductoEntity` o elimina su constructor vacío `protected ProductoEntity()`, ejecuta `gradle runJpa` y observa cómo falla la creación del proxy o la instanciación antes de restaurarlo.

---

### Tema 2: Ciclo de vida del EntityManager: Transient, Managed, Detached y Removed · Integración · 65 min

#### Explicación

Toda entidad JPA atraviesa cuatro estados frente a un `EntityManager` (contexto de persistencia / caché de primer nivel):

1. **Transient:** objeto recién creado con `new` que la base de datos aún no conoce.
2. **Managed:** objeto registrado con `em.persist(...)` o recuperado con `em.find(...)` mientras el `EntityManager` sigue abierto. Cualquier cambio a sus atributos se sincroniza automáticamente en SQL al hacer `commit()` gracias al mecanismo llamado ***dirty checking***, sin necesidad de volver a llamar `merge()`.
3. **Detached:** una vez cerrado el `EntityManager` (`em.close()`), el objeto sigue en RAM pero Hibernate deja de vigilarlo.
4. **Removed:** marcado con `em.remove(...)` para ejecutar `DELETE` en el próximo `commit()`.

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

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `em.getTransaction().begin() / commit()` | Delimita la unidad de trabajo; Hibernate hace *flush* SQL al confirmar | `persist()` o cambios en memoria no se escriben en H2 sin transacción |
| *Dirty checking* en estado `Managed` | Detecta automáticamente `cafe.actualizarPrecio(1550L)` y genera `UPDATE` | Llamarías `merge` innecesariamente sobre entidades ya gestionadas |
| `try (EntityManager em = emf.createEntityManager())` | Cierra la sesión y limpia la caché de primer nivel por caso de uso | Mantener un único `EntityManager` largo causa consumo de RAM y datos obsoletos |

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

1. Observa cómo `CAF-001` se creó con `1490L` y en la consulta posterior aparece con `1550` gracias al *dirty checking* dentro de la transacción.
2. Verifica que no hizo falta llamar a `em.merge(cafe)`.
3. **Rompe y comprueba · 2 min:** mueve `cafe.actualizarPrecio(1550L);` fuera del bloque `try (EntityManager em = ...)` (después de `commit()` y cierre), ejecuta `gradle runJpa` y comprueba que el precio almacenado sigue en `1490`. Restáuralo dentro de la transacción.

---

### Tema 3: Relaciones @ManyToOne y @OneToMany con FetchType.LAZY por defecto · Integración · 65 min

#### Explicación

En una tienda real, una categoría (`Bebidas`) agrupa varios productos (`@OneToMany`), y cada producto pertenece a una categoría (`@ManyToOne`). Una regla crítica de rendimiento en JPA: **`@OneToMany` viene por defecto en `FetchType.LAZY`** (perezoso: no carga la lista de productos hasta que alguien llama `cat.getProductos()`), mientras que **`@ManyToOne` viene por defecto en `FetchType.EAGER`** —por eso en código profesional fijamos explícitamente `@ManyToOne(fetch = FetchType.LAZY)` para nunca arrastrar grafos enormes automáticamente.

También recuerda mantener sincronizados ambos lados de una relación bidireccional usando un método helper (`categoria.agregarProducto(p)`), porque JPA persiste la columna física `@JoinColumn(name = "categoria_id")` desde el lado propietario (`ProductoEntity`).

#### Ejemplos

```animacion
j09-jpa-lazy
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `@ManyToOne(fetch = FetchType.LAZY)` | Evita cargar automáticamente la categoría cada vez que lees un producto | Con `EAGER` por defecto, consultas simples disparan `JOIN` o queries extra sin control |
| `mappedBy = "categoria"` en `@OneToMany` | Señala que `ProductoEntity.categoria` posee la clave foránea | Hibernate crearía una tabla intermedia innecesaria `categorias_productos_jpa` |
| Helper `agregarProducto(...)` | Mantiene consistentes lista en memoria y clave foránea `producto.asignarCategoria(this)` | `categoria_id` quedaría `NULL` y fallaría `optional = false` |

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

1. Confirma en `CategoriaEntity` y `ProductoEntity` que ambas relaciones usan `FetchType.LAZY`.
2. Comprueba que `agregarProducto` asigna ambos extremos antes de `em.persist(bebidas)`.
3. **Rompe y comprueba · 2 min:** en `DemoJpaTienda.java`, intenta leer `categorias.getFirst().getProductos().size()` *después* de cerrar `EntityManager` sobre una lista cargada sin `JOIN FETCH` y observa `LazyInitializationException`.

---

### Tema 4: El problema N+1 en SQL real y su solución con JOIN FETCH · Integración · 70 min

#### Explicación

`FetchType.LAZY` protege lecturas que no necesitan relaciones, pero introduce la trampa clásica de ORM: el **problema N+1**. Si ejecutas `SELECT c FROM CategoriaEntity c` (1 consulta SQL que devuelve `3` categorías) y dentro de un bucle llamas a `cat.getProductos().size()`, Hibernate lanza **1 consulta SQL adicional por cada categoría** (`1 + 3 = 4` sentencias). Con 500 categorías serían 501 viajes a la base de datos.

La solución estándar sin cambiar `FetchType.LAZY` globalmente es pedir los datos relacionados en esa consulta concreta mediante **`SELECT DISTINCT c FROM CategoriaEntity c JOIN FETCH c.productos`**, trayendo categorías y productos en **1 única sentencia SQL**.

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

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `hibernate.generate_statistics=true` | Expone `stats.getPrepareStatementCount()` para medir SQL real | No ves si una consulta limpia de Java disparó 1 o 100 SQL |
| `JOIN FETCH c.productos` | Carga la colección asociada en la misma consulta SQL | Bucle sobre categorías dispara `1 + N` consultas por red |
| `DISTINCT` en JPQL | Evita filas duplicadas de `CategoriaEntity` en memoria si tiene varios productos | Una categoría con 2 productos aparecería repetida en la lista |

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
2. Confirma que ambos bucles procesan exactamente `categorías=3, productos=4`, pero las sentencias caen de `4` a `1`.
3. **Rompe y comprueba · 2 min:** añade una cuarta categoría (`Snacks`) con un producto en `DemoJpaTienda.java`, ejecuta `gradle runJpa` y comprueba que el método sin `JOIN FETCH` sube automáticamente a `sentencias SQL=5` mientras `JOIN FETCH` permanece en `1`.

---

### Tema 5: Consultas JPQL y proyecciones a record DTO para lecturas eficientes · Integración · 60 min

#### Explicación

Cuando construyes listados o APIs de solo lectura, no necesitas que Hibernate instancie entidades pesadas, cree copias en memoria para *dirty checking* ni gestione relaciones bidireccionales. Basta con proyectar directamente las columnas necesarias desde **JPQL** hacia un **`record` DTO inmutable** (`ResumenProductoDto`) usando `SELECT new com.aurora.jpa.ResumenProductoDto(...)`.

Así combinas la seguridad de compilación de Java 25, inmutabilidad real sin boilerplate y una sola consulta SQL ligera que trae exactamente las columnas mostradas en pantalla.

#### Ejemplos

```animacion
j09-jpa-jpql-dto
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `record ResumenProductoDto(...)` | Modelo inmutable ligero exclusivo para consultas de lectura | Arrastras entidades mutables pensadas para escritura hasta la capa API |
| `SELECT new com.aurora.jpa.ResumenProductoDto(...)` | Invoca el constructor canónico del record directo desde JPQL | Tendrías que mapear manualmente arreglos `Object[]` propensos a errores de índice |
| Navegación `p.categoria.nombre` en JPQL | Resuelve el `JOIN` SQL implícito sin disparar consultas extra | Cargar `@Entity` completa obligaría a otro select o `JOIN FETCH` |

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
2. Verifica que `ResumenProductoDto` ordena correctamente por `p.sku` e incluye el precio actualizado `1550`.
3. **Rompe y comprueba · 2 min:** invierte el orden entre `p.sku` y `p.nombre` dentro de `SELECT new com.aurora.jpa.ResumenProductoDto(...)`, o quita un campo del constructor, y observa cómo Hibernate falla de inmediato indicando que no coincide la firma del constructor del DTO.

---

## Taller 9: Catálogo JPA en Hibernate + H2 sin N+1

**Objetivo:** ejecutar de extremo a extremo el módulo JPA/Hibernate 7 real contra H2 verificando el *dirty checking*, la detección estadística del problema N+1 (`4` sentencias), su corrección a `1` sentencia con `JOIN FETCH` y la proyección hacia `record` DTO.

1. Compila y ejecuta `DemoJpaTienda`:

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home gradle runJpa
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

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: jv9-n1
pregunta: ¿Cómo se resuelve el problema N+1 de consultas en JPA?
texto: JOIN FETCH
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
