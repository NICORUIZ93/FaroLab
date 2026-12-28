import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

export const JX_GATHER: LiveCodeConfig = {
  "title": "Lotes, ventanas y acumulados",
  "steps": [
    {
      "caption": "Lotes de tamaño fijo.",
      "files": [
        {
          "name": "Lotes.java",
          "code": "ventas.stream().gather(Gatherers.windowFixed(2)).toList()"
        }
      ],
      "active": "Lotes.java",
      "output": {
        "cmd": "java Lotes.java",
        "lines": [
          "[[10, 20], [30, 40], [50]]"
        ]
      }
    },
    {
      "caption": "Cada acumulado parcial.",
      "files": [
        {
          "name": "Lotes.java",
          "code": "gather(Gatherers.scan(() -> 0, Integer::sum))"
        }
      ],
      "active": "Lotes.java",
      "output": {
        "cmd": "java Lotes.java",
        "lines": [
          "[10, 30, 60, 100, 150]"
        ]
      }
    }
  ]
};

export const JX_SCOPED: LiveCodeConfig = {
  "title": "Un valor con fecha de caducidad",
  "steps": [
    {
      "caption": "Se liga al bloque.",
      "files": [
        {
          "name": "Contexto.java",
          "code": "ScopedValue.where(USUARIO, \"ana\").run(() -> registrar(\"compra\"));"
        }
      ],
      "active": "Contexto.java",
      "output": {
        "cmd": "java Contexto.java",
        "lines": [
          "ana -> compra"
        ]
      }
    },
    {
      "caption": "Al salir desaparece.",
      "files": [
        {
          "name": "Contexto.java",
          "code": "USUARIO.isBound()"
        }
      ],
      "active": "Contexto.java",
      "output": {
        "cmd": "java Contexto.java",
        "lines": [
          "fuera del alcance, ¿hay usuario? false"
        ]
      }
    }
  ]
};

export const JX_ESTRUCT: LiveCodeConfig = {
  "title": "Las tareas entran y salen juntas",
  "steps": [
    {
      "caption": "Dos tareas en el mismo bloque.",
      "files": [
        {
          "name": "Ficha.java",
          "code": "var p = scope.fork(Ficha::precio);\nvar s = scope.fork(Ficha::stock);"
        }
      ],
      "active": "Ficha.java",
      "output": {
        "cmd": "java --enable-preview --source 25 Ficha.java",
        "lines": [
          "precio 1200, stock 8"
        ]
      }
    },
    {
      "caption": "Se esperan juntas.",
      "files": [
        {
          "name": "Ficha.java",
          "code": "scope.join();"
        }
      ],
      "active": "Ficha.java",
      "output": {
        "cmd": "java --enable-preview --source 25 Ficha.java",
        "lines": [
          "en menos de 500 ms: true"
        ]
      }
    }
  ]
};

export const JX_ANOT: LiveCodeConfig = {
  "title": "Etiquetar y leer",
  "steps": [
    {
      "caption": "La etiqueta marca los campos.",
      "files": [
        {
          "name": "Reporte.java",
          "code": "record Producto(@Columna(\"Nombre\") String nombre,\n  @Columna(\"Precio\") int precio, String interno) {}"
        }
      ],
      "active": "Reporte.java",
      "output": {
        "cmd": "java Reporte.java",
        "lines": [
          "Nombre: Caja",
          "Precio: 1200"
        ]
      }
    },
    {
      "caption": "La reflexión la lee.",
      "files": [
        {
          "name": "Reporte.java",
          "code": "var columna = campo.getAnnotation(Columna.class);"
        }
      ],
      "active": "Reporte.java",
      "output": {
        "cmd": "java Reporte.java",
        "lines": [
          "Nombre: Caja",
          "Precio: 1200"
        ]
      }
    }
  ]
};

export const JX_JSPEC: LiveCodeConfig = {
  "title": "El null se caza al compilar",
  "steps": [
    {
      "caption": "El tipo declara que puede faltar.",
      "files": [
        {
          "name": "Cliente.java",
          "code": "static @Nullable String buscarCorreo(int id)"
        }
      ],
      "active": "Cliente.java",
      "output": {
        "cmd": "sh revisar.sh Cliente.java",
        "lines": [
          "error: [NullAway] dereferenced expression 'correo' is @Nullable"
        ]
      }
    },
    {
      "caption": "Comprobar quita el error.",
      "files": [
        {
          "name": "Cliente.java",
          "code": "if (correo != null) {\n    System.out.println(correo.length());\n}"
        }
      ],
      "active": "Cliente.java",
      "output": {
        "cmd": "sh revisar.sh Cliente.java",
        "lines": [
          "(sin errores)"
        ]
      }
    }
  ]
};

export const JX_GRAAL: LiveCodeConfig = {
  "title": "Compilar por adelantado",
  "steps": [
    {
      "caption": "Se compila a ejecutable.",
      "files": [
        {
          "name": "Cargar.java",
          "code": "native-image -o cargar Cargar"
        }
      ],
      "active": "Cargar.java",
      "output": {
        "cmd": "docker run … native-image",
        "lines": [
          "Finished generating",
          "/app/cargar (executable)"
        ]
      }
    },
    {
      "caption": "La reflexión no declarada falla.",
      "files": [
        {
          "name": "Cargar.java",
          "code": "Class.forName(nombre)"
        }
      ],
      "active": "Cargar.java",
      "output": {
        "cmd": "./cargar",
        "lines": [
          "java.lang.ClassNotFoundException: Cargar$Pago"
        ]
      }
    }
  ]
};
