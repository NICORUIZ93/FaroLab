import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

export const MGX_ATLAS: LiveCodeConfig = {
  "title": "Buscar aunque se escriba mal",
  "steps": [
    {
      "caption": "Índice de búsqueda.",
      "files": [
        {
          "name": "atlas.js",
          "code": "db.cafes.createSearchIndex('buscador', { mappings: { dynamic: true } });"
        }
      ],
      "active": "atlas.js",
      "output": {
        "cmd": "mongosh --file atlas.js",
        "lines": [
          "Café molido"
        ]
      }
    },
    {
      "caption": "Tolera una letra mala.",
      "files": [
        {
          "name": "atlas.js",
          "code": "text: { query: 'molidp', fuzzy: { maxEdits: 1 } }"
        }
      ],
      "active": "atlas.js",
      "output": {
        "cmd": "mongosh --file atlas.js",
        "lines": [
          "Café molido"
        ]
      }
    }
  ]
};

export const MGX_SEARCH: LiveCodeConfig = {
  "title": "Por palabra y por parecido",
  "steps": [
    {
      "caption": "El nombre pesa más.",
      "files": [
        {
          "name": "texto.js",
          "code": "createIndex({ nombre: 'text', detalle: 'text' },\n  { weights: { nombre: 5 }, default_language: 'spanish' })"
        }
      ],
      "active": "texto.js",
      "output": {
        "cmd": "mongosh --file texto.js",
        "lines": [
          "Caja reforzada 3.75",
          "Cinta 0.75"
        ]
      }
    }
  ]
};

export const MGX_GEO: LiveCodeConfig = {
  "title": "Lo más cercano",
  "steps": [
    {
      "caption": "Longitud primero.",
      "files": [
        {
          "name": "geo.js",
          "code": "coordinates: [-74.185, 4.630]"
        }
      ],
      "active": "geo.js",
      "output": {
        "cmd": "mongosh --file geo.js",
        "lines": [
          "Bosa 555 m"
        ]
      }
    },
    {
      "caption": "Ordena por distancia.",
      "files": [
        {
          "name": "geo.js",
          "code": "$geoNear: { maxDistance: 5000 }"
        }
      ],
      "active": "geo.js",
      "output": {
        "cmd": "mongosh --file geo.js",
        "lines": [
          "Bosa 555 m",
          "Kennedy 3336 m"
        ]
      }
    }
  ]
};

export const MGX_TS: LiveCodeConfig = {
  "title": "Medidas en el tiempo",
  "steps": [
    {
      "caption": "Se declara como serie.",
      "files": [
        {
          "name": "series.js",
          "code": "timeseries: { timeField: 'momento', metaField: 'sensor' }"
        }
      ],
      "active": "series.js",
      "output": {
        "cmd": "mongosh --file series.js",
        "lines": [
          "10:00 19",
          "11:00 21.5"
        ]
      }
    }
  ]
};

export const MGX_PROF: LiveCodeConfig = {
  "title": "Revisados contra devueltos",
  "steps": [
    {
      "caption": "Sin índice revisa todo.",
      "files": [
        {
          "name": "profiler.js",
          "code": "db.pedidos.find({ cliente: 'c7' })"
        }
      ],
      "active": "profiler.js",
      "output": {
        "cmd": "mongosh --file profiler.js",
        "lines": [
          "COLLSCAN revisados 20000 devueltos 100"
        ]
      }
    },
    {
      "caption": "Con índice, solo lo necesario.",
      "files": [
        {
          "name": "profiler.js",
          "code": "db.pedidos.createIndex({ cliente: 1 });"
        }
      ],
      "active": "profiler.js",
      "output": {
        "cmd": "mongosh --file profiler.js",
        "lines": [
          "IXSCAN { cliente: 1 } revisados 100 devueltos 100"
        ]
      }
    }
  ]
};

export const MGX_GRID: LiveCodeConfig = {
  "title": "Partir y volver a unir",
  "steps": [
    {
      "caption": "Sube el archivo en trozos.",
      "files": [
        {
          "name": "grid.sh",
          "code": "mongofiles -d archivos put video.bin"
        }
      ],
      "active": "grid.sh",
      "output": {
        "cmd": "docker exec ex-mg sh /tmp/grid.sh",
        "lines": [
          "video.bin\t30000000",
          "trozos 115"
        ]
      }
    },
    {
      "caption": "Vuelve idéntico.",
      "files": [
        {
          "name": "grid.sh",
          "code": "cmp video.bin ../video.bin"
        }
      ],
      "active": "grid.sh",
      "output": {
        "cmd": "docker exec ex-mg sh /tmp/grid.sh",
        "lines": [
          "IDENTICO"
        ]
      }
    }
  ]
};

export const MGX_DUMP: LiveCodeConfig = {
  "title": "Respaldar y comprobar",
  "steps": [
    {
      "caption": "Se exporta y se borra.",
      "files": [
        {
          "name": "respaldo.sh",
          "code": "mongodump --db tienda --gzip --archive=tienda.gz"
        }
      ],
      "active": "respaldo.sh",
      "output": {
        "cmd": "docker exec ex-mg sh /tmp/respaldo.sh",
        "lines": [
          "tras borrar: 0"
        ]
      }
    },
    {
      "caption": "Se restaura y se cuenta.",
      "files": [
        {
          "name": "respaldo.sh",
          "code": "mongorestore --gzip --archive=tienda.gz"
        }
      ],
      "active": "respaldo.sh",
      "output": {
        "cmd": "docker exec ex-mg sh /tmp/respaldo.sh",
        "lines": [
          "tras restaurar: 3"
        ]
      }
    }
  ]
};
