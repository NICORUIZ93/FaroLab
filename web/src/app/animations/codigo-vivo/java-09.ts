import { LiveCodeConfig } from './codigo-vivo-model';

export const J09_JPA_ENTITY: LiveCodeConfig = {
  title: 'Java 25 + JPA: entidades mutables con @Entity y constructor vacío vs record',
  steps: [
    {
      caption: 'Error típico: declarar un record de Java como @Entity falla en Hibernate porque los records son final e inmutables sin constructor sin argumentos.',
      files: [{
        name: 'ProductoRecordRoto.java',
        code: '@Entity // ✘ JPA/Hibernate necesita proxy e instanciación vía constructor vacío\npublic record ProductoRecord(@Id Long id, String sku) {}',
      }],
      active: 'ProductoRecordRoto.java',
      output: {
        cmd: 'Persistence.createEntityManagerFactory("aurora-pu")',
        lines: ['✘ InstantiationException / MappingException: entity must have a default constructor and non-final fields'],
      },
    },
    {
      caption: 'Solución: modelar @Entity como clase no final con constructor protected vacío y reservar record para proyecciones DTO de lectura.',
      files: [{
        name: 'ProductoEntity.java',
        code: '@Entity\n@Table(name = "productos_jpa")\npublic class ProductoEntity {\n    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n    @Column(nullable = false, unique = true) private String sku;\n    protected ProductoEntity() {}\n}',
      }],
      active: 'ProductoEntity.java',
      output: {
        cmd: 'gradle runJpa (Hibernate ORM 7.4.15.Final)',
        lines: ['✔ Entidades CategoriaEntity y ProductoEntity mapeadas en aurora_jpa'],
      },
    },
  ],
};

export const J09_JPA_CICLO_VIDA: LiveCodeConfig = {
  title: 'Java 25 + JPA: ciclo de vida del EntityManager y dirty checking',
  steps: [
    {
      caption: 'Error típico: llamar a em.merge() o intentar hacer dirty checking fuera de una transacción activa después de cerrar el EntityManager.',
      files: [{
        name: 'DetachedError.java',
        code: 'ProductoEntity cafe = em.find(ProductoEntity.class, 1L);\nem.close(); // cafe ahora está Detached\ncafe.actualizarPrecio(1550L); // ✘ Ningún UPDATE se dispara en la BD',
      }],
      active: 'DetachedError.java',
      output: {
        cmd: 'Consulta posterior',
        lines: ['✘ El precio en BD sigue en 1490 porque la entidad ya estaba Detached'],
      },
    },
    {
      caption: 'Solución: modificar la entidad en estado Managed dentro de em.getTransaction() para que Hibernate sincronice cambios por dirty checking al hacer commit.',
      files: [{
        name: 'DemoJpaTienda.java',
        code: 'em.getTransaction().begin();\nProductoEntity cafe = new ProductoEntity("CAF-001", "Café de Origen", 1490L);\nbebidas.agregarProducto(cafe);\nem.persist(bebidas);\ncafe.actualizarPrecio(1550L); // ✔ Hibernate detecta el cambio antes del commit\nem.getTransaction().commit();',
      }],
      active: 'DemoJpaTienda.java',
      output: {
        cmd: 'gradle runJpa',
        lines: ['✔ ResumenProductoDto[sku=CAF-001, ..., precioCentavos=1550] persistido por dirty checking'],
      },
    },
  ],
};

export const J09_JPA_LAZY: LiveCodeConfig = {
  title: 'Java 25 + JPA: FetchType.LAZY y cómo evitar LazyInitializationException',
  steps: [
    {
      caption: 'Error típico: acceder a una relación @OneToMany(fetch = LAZY) después de cerrar el EntityManager lanza LazyInitializationException.',
      files: [{
        name: 'LazyFueraDeSesion.java',
        code: 'CategoriaEntity cat;\ntry (EntityManager em = emf.createEntityManager()) {\n    cat = em.find(CategoriaEntity.class, 1L);\n}\ncat.getProductos().size(); // ✘ EntityManager ya cerró',
      }],
      active: 'LazyFueraDeSesion.java',
      output: {
        cmd: 'Acceso fuera de sesión JPA',
        lines: ['✘ LazyInitializationException: Cannot lazily initialize collection of role \'CategoriaEntity.productos\' (no Session)'],
      },
    },
    {
      caption: 'Solución: mantener LAZY por defecto para evitar traer tablas enteras y cargar la colección dentro de la transacción o mediante JOIN FETCH.',
      files: [{
        name: 'CategoriaEntity.java',
        code: '@OneToMany(mappedBy = "categoria", fetch = FetchType.LAZY, cascade = CascadeType.ALL)\nprivate List<ProductoEntity> productos = new ArrayList<>();',
      }],
      active: 'CategoriaEntity.java',
      output: {
        cmd: 'gradle runJpa',
        lines: ['✔ Carga bajo demanda dentro de la sesión abierta o precargada con JOIN FETCH'],
      },
    },
  ],
};

export const J09_JPA_N_MAS_1: LiveCodeConfig = {
  title: 'Java 25 + JPA: detectar N+1 con estadísticas reales y corregirlo con JOIN FETCH',
  steps: [
    {
      caption: 'Error típico: ejecutar "SELECT c FROM CategoriaEntity c" e iterar c.getProductos() dispara 1 consulta inicial + N consultas extra (1+3 = 4 SQL).',
      files: [{
        name: 'ConsultaNMas1.java',
        code: 'List<CategoriaEntity> categorias = em.createQuery("SELECT c FROM CategoriaEntity c", CategoriaEntity.class).getResultList();\nfor (CategoriaEntity cat : categorias) {\n    totalProductos += cat.getProductos().size(); // ✘ Dispara 1 SELECT extra por cada categoría\n}',
      }],
      active: 'ConsultaNMas1.java',
      output: {
        cmd: 'gradle runJpa (hibernate.generate_statistics=true)',
        lines: ['✘ N+1 sin JOIN FETCH -> categorías=3, productos=4, sentencias SQL=4'],
      },
    },
    {
      caption: 'Solución: usar SELECT DISTINCT c FROM CategoriaEntity c JOIN FETCH c.productos para traer todo en una sola sentencia SQL.',
      files: [{
        name: 'DemoJpaTienda.java',
        code: 'List<CategoriaEntity> categorias = em.createQuery(\n        "SELECT DISTINCT c FROM CategoriaEntity c JOIN FETCH c.productos",\n        CategoriaEntity.class\n).getResultList();',
      }],
      active: 'DemoJpaTienda.java',
      output: {
        cmd: 'gradle runJpa',
        lines: ['✔ Con JOIN FETCH -> categorías=3, productos=4, sentencias SQL=1'],
      },
    },
  ],
};

export const J09_JPA_JPQL_DTO: LiveCodeConfig = {
  title: 'Java 25 + JPA: proyecciones JPQL directas a record DTO sin entidades pesadas',
  steps: [
    {
      caption: 'Error típico: traer grafos completos de @Entity para solo mostrar SKU, nombre, categoría y precio desperdicia memoria y dirty checking.',
      files: [{
        name: 'LecturaPesada.java',
        code: '// ✘ Hibernate rastrea snapshots de cada entidad aunque no vas a modificar nada\nList<ProductoEntity> lista = em.createQuery("SELECT p FROM ProductoEntity p", ProductoEntity.class).getResultList();',
      }],
      active: 'LecturaPesada.java',
      output: {
        cmd: 'Lectura de catálogo',
        lines: ['✘ Carga entidad completa + dispara SELECT extra al leer p.getCategoria().getNombre()'],
      },
    },
    {
      caption: 'Solución: proyectar con constructor expression (SELECT new com.aurora.jpa.ResumenProductoDto(...)) directo a un record inmutable en 1 SQL.',
      files: [{
        name: 'DemoJpaTienda.java',
        code: 'List<ResumenProductoDto> catalogoDto = em.createQuery("""\n        SELECT new com.aurora.jpa.ResumenProductoDto(p.sku, p.nombre, p.categoria.nombre, p.precioCentavos)\n        FROM ProductoEntity p ORDER BY p.sku\n        """, ResumenProductoDto.class).getResultList();',
      }],
      active: 'DemoJpaTienda.java',
      output: {
        cmd: 'gradle runJpa',
        lines: ['✔ Proyección DTO -> [ResumenProductoDto[sku=CAF-001, ..., precioCentavos=1550], ...], SQL=1'],
      },
    },
  ],
};
