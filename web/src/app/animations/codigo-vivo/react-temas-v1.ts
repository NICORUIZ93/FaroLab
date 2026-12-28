import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

export const RXT_TS: LiveCodeConfig = {
  "title": "El tipo te frena antes",
  "steps": [
    {
      "caption": "El componente declara qué recibe.",
      "files": [
        {
          "name": "Tarjeta.tsx",
          "code": "type Producto = { id: number; nombre: string; precio: number };"
        }
      ],
      "active": "Tarjeta.tsx",
      "output": {
        "cmd": "npx tsc -p .",
        "lines": [
          "(sin errores)"
        ]
      }
    },
    {
      "caption": "Un texto donde va un número: error.",
      "files": [
        {
          "name": "mal.tsx",
          "code": "<Tarjeta producto={{ id: 1, nombre: 'Caja', precio: '1200' }} />"
        }
      ],
      "active": "mal.tsx",
      "output": {
        "cmd": "npx tsc -p .",
        "lines": [
          "error TS2322: Type 'string' is not assignable to type 'number'."
        ]
      }
    }
  ]
};

export const RXT_ESTILOS: LiveCodeConfig = {
  "title": "Cada clase, única",
  "steps": [
    {
      "caption": "La clase se pide al objeto importado.",
      "files": [
        {
          "name": "Etiqueta.jsx",
          "code": "const clase = stock > 0 ? css.tarjeta : `${css.tarjeta} ${css.agotado}`;"
        }
      ],
      "active": "Etiqueta.jsx",
      "output": {
        "cmd": "npx vitest run",
        "lines": [
          "Tests  1 passed (1)"
        ]
      }
    }
  ]
};

export const RXT_REDUCER: LiveCodeConfig = {
  "title": "Acción entra, estado sale",
  "steps": [
    {
      "caption": "El botón despacha una intención.",
      "files": [
        {
          "name": "Carrito.jsx",
          "code": "despachar({ tipo: 'agregar', id: 'caja' })"
        }
      ],
      "active": "Carrito.jsx",
      "output": {
        "cmd": "npx vitest run",
        "lines": [
          "Test Files  1 passed (1)",
          "Tests  1 passed (1)"
        ]
      }
    },
    {
      "caption": "La reductora decide el estado nuevo.",
      "files": [
        {
          "name": "carrito.js",
          "code": "case 'agregar':\n  return { ...estado, [accion.id]: (estado[accion.id] ?? 0) + 1 };"
        }
      ],
      "active": "carrito.js",
      "output": {
        "cmd": "npx vitest run",
        "lines": [
          "Tests  1 passed (1)"
        ]
      }
    }
  ]
};

export const RXT_REF: LiveCodeConfig = {
  "title": "Una caja que no repinta",
  "steps": [
    {
      "caption": "La referencia apunta al input real.",
      "files": [
        {
          "name": "Buscador.jsx",
          "code": "useEffect(() => caja.current.focus(), []);\n<input ref={caja} />"
        }
      ],
      "active": "Buscador.jsx",
      "output": {
        "cmd": "npx vitest run",
        "lines": [
          "Tests  1 passed (1)"
        ]
      }
    }
  ]
};

export const RXT_FORM: LiveCodeConfig = {
  "title": "El esquema decide",
  "steps": [
    {
      "caption": "El esquema dice qué es válido.",
      "files": [
        {
          "name": "Alta.jsx",
          "code": "correo: z.email('Correo inválido'),\nclave: z.string().min(8, 'Mínimo 8 caracteres'),"
        }
      ],
      "active": "Alta.jsx",
      "output": {
        "cmd": "npx vitest run",
        "lines": [
          "[ 'Correo inválido', 'Mínimo 8 caracteres' ]"
        ]
      }
    },
    {
      "caption": "Con datos válidos sí se guarda.",
      "files": [
        {
          "name": "alta.test.jsx",
          "code": "fireEvent.click(screen.getByText('Crear'));"
        }
      ],
      "active": "alta.test.jsx",
      "output": {
        "cmd": "npx vitest run",
        "lines": [
          "Tests  1 passed (1)"
        ]
      }
    }
  ]
};

export const RXT_JWT: LiveCodeConfig = {
  "title": "Firma que no se puede falsificar",
  "steps": [
    {
      "caption": "Sin token no hay datos.",
      "files": [
        {
          "name": "cliente.js",
          "code": "await pedir();"
        }
      ],
      "active": "cliente.js",
      "output": {
        "cmd": "node cliente.js",
        "lines": [
          "401 sin permiso"
        ]
      }
    },
    {
      "caption": "Con token firmado, sí.",
      "files": [
        {
          "name": "servidor.js",
          "code": "const usuario = leer(token);\nres.end('pedidos de ' + usuario.sub);"
        }
      ],
      "active": "servidor.js",
      "output": {
        "cmd": "node cliente.js",
        "lines": [
          "200 pedidos de ana"
        ]
      }
    },
    {
      "caption": "Alterado, se rechaza.",
      "files": [
        {
          "name": "cliente.js",
          "code": "await pedir(token.slice(0, -2) + 'xx');"
        }
      ],
      "active": "cliente.js",
      "output": {
        "cmd": "node cliente.js",
        "lines": [
          "401 sin permiso"
        ]
      }
    }
  ]
};

export const RXT_WS: LiveCodeConfig = {
  "title": "El servidor empuja",
  "steps": [
    {
      "caption": "Se abre y se cierra en el efecto.",
      "files": [
        {
          "name": "Precio.jsx",
          "code": "const canal = new WebSocket(url);\nreturn () => canal.close();"
        }
      ],
      "active": "Precio.jsx",
      "output": {
        "cmd": "npx vitest run",
        "lines": [
          "Test Files  1 passed (1)",
          "Tests  1 passed (1)"
        ]
      }
    },
    {
      "caption": "El servidor envía sin que pregunten.",
      "files": [
        {
          "name": "precio.test.jsx",
          "code": "c.send(JSON.stringify({ precio: 1200 }))"
        }
      ],
      "active": "precio.test.jsx",
      "output": {
        "cmd": "npx vitest run",
        "lines": [
          "Test Files  1 passed (1)",
          "Tests  1 passed (1)"
        ]
      }
    }
  ]
};

export const RXT_LAZY: LiveCodeConfig = {
  "title": "Descargar solo al usar",
  "steps": [
    {
      "caption": "Al pedirlo aparece el sustituto.",
      "files": [
        {
          "name": "Perezoso.jsx",
          "code": "<Suspense fallback={<p>Cargando…</p>}>\n  <Ayuda />\n</Suspense>"
        }
      ],
      "active": "Perezoso.jsx",
      "output": {
        "cmd": "npx vitest run",
        "lines": [
          "Test Files  1 passed (1)",
          "Tests  1 passed (1)"
        ]
      }
    },
    {
      "caption": "Llega el archivo y se pinta.",
      "files": [
        {
          "name": "Ayuda.jsx",
          "code": "export default function Ayuda() { ... }"
        }
      ],
      "active": "Ayuda.jsx",
      "output": {
        "cmd": "npx vitest run",
        "lines": [
          "Test Files  1 passed (1)",
          "Tests  1 passed (1)"
        ]
      }
    }
  ]
};

export const RXT_ERR: LiveCodeConfig = {
  "title": "El fallo queda encerrado",
  "steps": [
    {
      "caption": "Un hijo lanza al pintar.",
      "files": [
        {
          "name": "barrera.test.jsx",
          "code": "function Rota() {\n  throw new Error('precio sin definir');\n}"
        }
      ],
      "active": "barrera.test.jsx",
      "output": {
        "cmd": "npx vitest run",
        "lines": [
          "registrado: precio sin definir"
        ]
      }
    },
    {
      "caption": "El resto de la página sigue.",
      "files": [
        {
          "name": "Barrera.jsx",
          "code": "if (this.state.error) return <p role=\"alert\">Esta parte falló</p>;"
        }
      ],
      "active": "Barrera.jsx",
      "output": {
        "cmd": "npx vitest run",
        "lines": [
          "TiendaEsta parte falló"
        ]
      }
    }
  ]
};

export const RXT_E2E: LiveCodeConfig = {
  "title": "Un navegador hace de cliente",
  "steps": [
    {
      "caption": "Abre la app y hace clic.",
      "files": [
        {
          "name": "carrito.spec.js",
          "code": "await page.goto('/');\nawait page.getByRole('button', { name: 'Caja' }).click();"
        }
      ],
      "active": "carrito.spec.js",
      "output": {
        "cmd": "npx playwright test",
        "lines": [
          "el cliente arma y vacía el carrito"
        ]
      }
    },
    {
      "caption": "Comprueba lo que ve el cliente.",
      "files": [
        {
          "name": "carrito.spec.js",
          "code": "await expect(page.getByText('Unidades: 0')).toBeVisible();"
        }
      ],
      "active": "carrito.spec.js",
      "output": {
        "cmd": "npx playwright test",
        "lines": [
          "1 passed"
        ]
      }
    }
  ]
};

export const RXT_NEXT: LiveCodeConfig = {
  "title": "El HTML llega hecho",
  "steps": [
    {
      "caption": "El componente corre en el servidor.",
      "files": [
        {
          "name": "page.js",
          "code": "export default async function Inicio() {\n  console.log('esto se imprime en el servidor');"
        }
      ],
      "active": "page.js",
      "output": {
        "cmd": "npm run build",
        "lines": [
          "esto se imprime en el servidor"
        ]
      }
    },
    {
      "caption": "Solo lo interactivo viaja como código.",
      "files": [
        {
          "name": "Contador.js",
          "code": "'use client';\nconst [n, setN] = useState(0);"
        }
      ],
      "active": "Contador.js",
      "output": {
        "cmd": "curl localhost:3005",
        "lines": [
          "<li>Caja</li><li>Cinta</li>",
          "Visitas: 0"
        ]
      }
    }
  ]
};
