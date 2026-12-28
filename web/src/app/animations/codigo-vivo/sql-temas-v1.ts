import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

export const SQLX_LATERAL: LiveCodeConfig = {
  "title": "Los dos mejores de cada uno",
  "steps": [
    {
      "caption": "La subconsulta mira la fila de fuera.",
      "files": [
        {
          "name": "lateral.sql",
          "code": "WHERE cliente_id = c.id\nORDER BY total DESC LIMIT 2"
        }
      ],
      "active": "lateral.sql",
      "output": {
        "cmd": "psql -d p < lateral.sql",
        "lines": [
          "Ana    |      2 |   300",
          "Ana    |      3 |   120"
        ]
      }
    },
    {
      "caption": "Quien no tiene pedidos se conserva.",
      "files": [
        {
          "name": "lateral.sql",
          "code": "LEFT JOIN LATERAL (...) p ON true"
        }
      ],
      "active": "lateral.sql",
      "output": {
        "cmd": "psql -d p < lateral.sql",
        "lines": [
          "Sofía  |        |"
        ]
      }
    }
  ]
};

export const SQLX_UPSERT: LiveCodeConfig = {
  "title": "Insertar o actualizar, sin carreras",
  "steps": [
    {
      "caption": "Si ya existe, suma.",
      "files": [
        {
          "name": "upsert.sql",
          "code": "ON CONFLICT (sku) DO UPDATE\nSET unidades = stock.unidades + EXCLUDED.unidades;"
        }
      ],
      "active": "upsert.sql",
      "output": {
        "cmd": "psql -d p < upsert.sql",
        "lines": [
          "CAJA  |        8",
          "CINTA |       10"
        ]
      }
    },
    {
      "caption": "MERGE aplica varias reglas.",
      "files": [
        {
          "name": "upsert.sql",
          "code": "WHEN MATCHED AND c.unidades = 0 THEN DELETE"
        }
      ],
      "active": "upsert.sql",
      "output": {
        "cmd": "psql -d p < upsert.sql",
        "lines": [
          "CINTA |       10",
          "SELLO |        4"
        ]
      }
    }
  ]
};

export const SQLX_VACUUM: LiveCodeConfig = {
  "title": "Versiones muertas",
  "steps": [
    {
      "caption": "Actualizar duplica el espacio.",
      "files": [
        {
          "name": "vacuum.sql",
          "code": "UPDATE evento SET dato = repeat('y', 100);"
        }
      ],
      "active": "vacuum.sql",
      "output": {
        "cmd": "psql -d p < vacuum.sql",
        "lines": [
          "6904 kB",
          "13 MB"
        ]
      }
    },
    {
      "caption": "Con VACUUM se reutiliza.",
      "files": [
        {
          "name": "vacuum.sql",
          "code": "VACUUM evento;\nUPDATE evento SET dato = repeat('z', 100);"
        }
      ],
      "active": "vacuum.sql",
      "output": {
        "cmd": "psql -d p < vacuum.sql",
        "lines": [
          "13 MB"
        ]
      }
    }
  ]
};

export const SQLX_MATVIEW: LiveCodeConfig = {
  "title": "Una foto del reporte",
  "steps": [
    {
      "caption": "Se guarda el resultado.",
      "files": [
        {
          "name": "materializada.sql",
          "code": "CREATE MATERIALIZED VIEW ventas_dia AS\nSELECT dia, sum(total) ..."
        }
      ],
      "active": "materializada.sql",
      "output": {
        "cmd": "psql -d p < materializada.sql",
        "lines": [
          "2026-12-02 |    70"
        ]
      }
    },
    {
      "caption": "Refrescar trae lo nuevo.",
      "files": [
        {
          "name": "materializada.sql",
          "code": "REFRESH MATERIALIZED VIEW CONCURRENTLY ventas_dia;"
        }
      ],
      "active": "materializada.sql",
      "output": {
        "cmd": "psql -d p < materializada.sql",
        "lines": [
          "2026-12-02 |   100"
        ]
      }
    }
  ]
};

export const SQLX_RLS: LiveCodeConfig = {
  "title": "Cada quien, sus filas",
  "steps": [
    {
      "caption": "La política filtra sola.",
      "files": [
        {
          "name": "permisos.sql",
          "code": "CREATE POLICY solo_mi_empresa ON pedido\n  USING (empresa = current_setting('app.empresa', true));"
        }
      ],
      "active": "permisos.sql",
      "output": {
        "cmd": "psql -d p < permisos.sql",
        "lines": [
          "1 | acme    | cajas"
        ]
      }
    },
    {
      "caption": "Sin permiso, no borra.",
      "files": [
        {
          "name": "permisos.sql",
          "code": "DELETE FROM pedido;"
        }
      ],
      "active": "permisos.sql",
      "output": {
        "cmd": "psql -d p < permisos.sql",
        "lines": [
          "ERROR:  permission denied for table pedido"
        ]
      }
    }
  ]
};

export const SQLX_PGSS: LiveCodeConfig = {
  "title": "Quién gasta el tiempo",
  "steps": [
    {
      "caption": "Las consultas iguales se agrupan.",
      "files": [
        {
          "name": "lentas.sql",
          "code": "WHERE ciudad = 'c7'\nWHERE ciudad = 'c9'"
        }
      ],
      "active": "lentas.sql",
      "output": {
        "cmd": "psql -d p < lentas.sql",
        "lines": [
          "     2 | t     | SELECT count(*) FROM cliente WHERE ciudad = $1"
        ]
      }
    },
    {
      "caption": "Se ordena por tiempo total.",
      "files": [
        {
          "name": "lentas.sql",
          "code": "ORDER BY total_exec_time DESC;"
        }
      ],
      "active": "lentas.sql",
      "output": {
        "cmd": "psql -d p < lentas.sql",
        "lines": [
          "     1 | t     | SELECT count(*) FROM cliente WHERE id = $1"
        ]
      }
    }
  ]
};
