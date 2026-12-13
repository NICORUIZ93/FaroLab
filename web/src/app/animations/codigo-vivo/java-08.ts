import { LiveCodeConfig } from './codigo-vivo-model';

export const J08_JDBC_CONEXION: LiveCodeConfig = {
  title: 'Java 25 + JDBC: abrir conexiones con try-with-resources sin fugas',
  steps: [
    {
      caption: 'Error típico: abrir Connection, Statement y ResultSet sin try-with-resources filtra conexiones en cuanto ocurre una SQLException.',
      files: [{
        name: 'ConexionConFuga.java',
        code: '// ✘ Si query() lanza SQLException, conn.close() nunca se ejecuta\nConnection conn = DriverManager.getConnection(url, "sa", "");\nPreparedStatement ps = conn.prepareStatement(sql);\nResultSet rs = ps.executeQuery();',
      }],
      active: 'ConexionConFuga.java',
      output: {
        cmd: 'Bajo errores o tráfico sostenido',
        lines: ['✘ Fuga de descriptores y pool agotado tras fallos repetidos'],
      },
    },
    {
      caption: 'Solución: encapsular Connection, PreparedStatement y ResultSet dentro de try-with-resources para cierre automático en orden inverso.',
      files: [{
        name: 'DemoJdbcTienda.java',
        code: 'try (Connection conn = DriverManager.getConnection("jdbc:h2:mem:aurora_jdbc;DB_CLOSE_DELAY=-1", "sa", "");\n     PreparedStatement ps = conn.prepareStatement("SELECT sku, nombre, precio_centavos, stock FROM productos WHERE sku = ?")) {\n    ps.setString(1, "CAF-001");\n    try (ResultSet rs = ps.executeQuery()) { ... }\n}',
      }],
      active: 'DemoJdbcTienda.java',
      output: {
        cmd: 'gradle runJdbc',
        lines: ['✔ Conexión, PreparedStatement y ResultSet cerrados automáticamente al salir del try'],
      },
    },
  ],
};

export const J08_JDBC_SQLI: LiveCodeConfig = {
  title: 'Java 25 + JDBC: PreparedStatement vs SQL Injection',
  steps: [
    {
      caption: 'Error típico: concatenar texto del usuario dentro del SQL permite inyectar "\' OR \'1\'=\'1" y exponer toda la tabla.',
      files: [{
        name: 'DaoVulnerable.java',
        code: 'String ataque = "\' OR \'1\'=\'1";\nString sql = "SELECT sku, nombre, precio_centavos, stock FROM productos WHERE nombre = \'" + ataque + "\'";\ntry (Statement st = conn.createStatement(); ResultSet rs = st.executeQuery(sql)) {\n    // ✘ Devuelve toda la tabla productos\n}',
      }],
      active: 'DaoVulnerable.java',
      output: {
        cmd: 'gradle runJdbc (consulta insegura)',
        lines: ['✘ SQLi con concatenación (\' OR \'1\'=\'1): filas=2 (expuso CAF-001 y PAN-002)'],
      },
    },
    {
      caption: 'Solución: usar PreparedStatement con marcadores ? para que la BD trate el parámetro siempre como dato literal.',
      files: [{
        name: 'ProductoDao.java',
        code: 'String sql = "SELECT sku, nombre, precio_centavos, stock FROM productos WHERE sku = ?";\ntry (PreparedStatement ps = conn.prepareStatement(sql)) {\n    ps.setString(1, "\' OR \'1\'=\'1");\n    try (ResultSet rs = ps.executeQuery()) { ... }\n}',
      }],
      active: 'ProductoDao.java',
      output: {
        cmd: 'gradle runJdbc (consulta parametrizada)',
        lines: ['✔ PreparedStatement con \'?\': encontrado=false (0 filas expuestas)'],
      },
    },
  ],
};

export const J08_JDBC_DAO: LiveCodeConfig = {
  title: 'Java 25 + JDBC: aislar SQL en ProductoDao mapeando a record',
  steps: [
    {
      caption: 'Error típico: propagar ResultSet fuera del DAO o mezclar consultas SQL dentro de la lógica de negocio acopla toda la app a JDBC.',
      files: [{
        name: 'ResultSetFiltrado.java',
        code: '// ✘ Devolver ResultSet acopla la capa superior y deja el cursor abierto fuera del try\npublic ResultSet buscar(Connection conn, String sku) { return ps.executeQuery(); }',
      }],
      active: 'ResultSetFiltrado.java',
      output: {
        cmd: 'Uso tras cerrar try-with-resources',
        lines: ['✘ JdbcSQLNonTransientException: The object is already closed'],
      },
    },
    {
      caption: 'Solución: materializar cada fila dentro del DAO en un record inmutable del dominio (Optional<Producto>) antes de cerrar el ResultSet.',
      files: [{
        name: 'ProductoDao.java',
        code: 'public record Producto(String sku, String nombre, long precioCentavos, int stock) {}\n\nprivate List<Producto> mapearLista(ResultSet rs) throws SQLException {\n    List<Producto> resultado = new ArrayList<>();\n    while (rs.next()) {\n        resultado.add(new Producto(rs.getString("sku"), rs.getString("nombre"), rs.getLong("precio_centavos"), rs.getInt("stock")));\n    }\n    return resultado;\n}',
      }],
      active: 'ProductoDao.java',
      output: {
        cmd: 'gradle runJdbc',
        lines: ['✔ Mapeo limpio: Producto[sku=CAF-001, nombre=Café de Origen 250g, precioCentavos=1490, stock=5]'],
      },
    },
  ],
};

export const J08_JDBC_TX: LiveCodeConfig = {
  title: 'Java 25 + JDBC: transacciones ACID con setAutoCommit(false), commit y rollback',
  steps: [
    {
      caption: 'Error típico: ejecutar dos UPDATE con autoCommit=true deja descontado CAF-001 aunque falle PAN-002 a mitad del pedido.',
      files: [{
        name: 'PedidoSinTransaccion.java',
        code: '// ✘ Cada executeUpdate hace commit inmediato\ndao.descontarStock(conn, "CAF-001", 2);  // queda en 3\ndao.descontarStock(conn, "PAN-002", 99); // lanza error, pero CAF-001 ya quedó cobrado',
      }],
      active: 'PedidoSinTransaccion.java',
      output: {
        cmd: 'Estado inconsistente tras fallo',
        lines: ['✘ CAF-001 bajó a 3 aunque el pedido fracasó en PAN-002'],
      },
    },
    {
      caption: 'Solución: desactivar autoCommit, hacer commit() solo si ambas operaciones triunfan y ejecutar rollback() en el bloque catch.',
      files: [{
        name: 'ProductoDao.java',
        code: 'conn.setAutoCommit(false);\ntry {\n    descontarStock(conn, sku1, cant1);\n    descontarStock(conn, sku2, cant2);\n    conn.commit();\n} catch (RuntimeException | SQLException error) {\n    conn.rollback();\n    throw error;\n} finally {\n    conn.setAutoCommit(autoCommitOriginal);\n}',
      }],
      active: 'ProductoDao.java',
      output: {
        cmd: 'gradle runJdbc',
        lines: [
          '✔ Rollback ejecutado: Sin stock suficiente para PAN-002 (pedido=99)',
          '✔ CAF-001 tras rollback (debe seguir en 5): ... stock=5',
        ],
      },
    },
  ],
};

export const J08_JDBC_H2_VIVO: LiveCodeConfig = {
  title: 'Java 25 + JDBC: prueba real contra H2 verificando rollback y commit',
  steps: [
    {
      caption: 'Error típico: validar existencia en Java con SELECT y luego UPDATE sin condición atómica permite stock negativo bajo concurrencia.',
      files: [{
        name: 'UpdateSinGuardia.java',
        code: '// ✘ Entre el SELECT y el UPDATE otro cliente puede agotar el stock\n"UPDATE productos SET stock = stock - ? WHERE sku = ?"',
      }],
      active: 'UpdateSinGuardia.java',
      output: {
        cmd: 'CHECK (stock >= 0) en H2',
        lines: ['✘ JdbcSQLIntegrityConstraintViolationException: Check constraint violation'],
      },
    },
    {
      caption: 'Solución: incluir AND stock >= ? en el UPDATE y verificar el conteo de filas actualizadas junto con pruebas en vivo sobre H2.',
      files: [{
        name: 'ProductoDao.java',
        code: 'String sql = "UPDATE productos SET stock = stock - ? WHERE sku = ? AND stock >= ?";\ntry (PreparedStatement ps = conn.prepareStatement(sql)) {\n    ps.setInt(1, cantidad); ps.setString(2, sku); ps.setInt(3, cantidad);\n    if (ps.executeUpdate() == 0) throw new IllegalStateException("Sin stock suficiente para " + sku + " (pedido=" + cantidad + ")");\n}',
      }],
      active: 'ProductoDao.java',
      output: {
        cmd: 'gradle runJdbc',
        lines: [
          '✔ CAF-001 tras commit válido (debe bajar a 3): Producto[sku=CAF-001, ..., stock=3]',
          '✔ PAN-002 tras commit válido (debe bajar a 1): Producto[sku=PAN-002, ..., stock=1]',
        ],
      },
    },
  ],
};
