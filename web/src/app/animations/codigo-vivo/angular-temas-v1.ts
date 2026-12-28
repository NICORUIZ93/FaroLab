import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

export const NGT_PWA: LiveCodeConfig = {
  "title": "Abrir sin internet",
  "steps": [
    {
      "caption": "Se registra el service worker.",
      "files": [
        {
          "name": "app.config.ts",
          "code": "provideServiceWorker('ngsw-worker.js', {\n  enabled: !isDevMode(),\n})"
        }
      ],
      "active": "app.config.ts",
      "output": {
        "cmd": "npx ng build",
        "lines": [
          "ngsw-worker.js",
          "manifest.webmanifest"
        ]
      }
    },
    {
      "caption": "Sin red, los archivos salen de la copia.",
      "files": [
        {
          "name": "sin-red.mjs",
          "code": "await contexto.setOffline(true);\nawait pagina.reload();"
        }
      ],
      "active": "sin-red.mjs",
      "output": {
        "cmd": "node sin-red.mjs",
        "lines": [
          "sin red, título: Pwa"
        ]
      }
    }
  ]
};

export const NGT_MATERIAL: LiveCodeConfig = {
  "title": "Componentes que ya vienen",
  "steps": [
    {
      "caption": "Se importa solo lo que se usa.",
      "files": [
        {
          "name": "app.ts",
          "code": "imports: [MatButtonModule, MatToolbarModule],\ntemplate: `<button matButton=\"filled\" (click)=\"sumar()\">Agregar</button>`"
        }
      ],
      "active": "app.ts",
      "output": {
        "cmd": "npx ng test --watch=false",
        "lines": [
          "Tests  1 passed (1)"
        ]
      }
    }
  ]
};

export const NGT_TAILWIND: LiveCodeConfig = {
  "title": "Solo el CSS que usas",
  "steps": [
    {
      "caption": "Las clases van en la plantilla.",
      "files": [
        {
          "name": "app.ts",
          "code": "<article class=\"mx-auto max-w-sm rounded-xl border p-4 md:p-8\">"
        }
      ],
      "active": "app.ts",
      "output": {
        "cmd": "npx ng build",
        "lines": [
          "Application bundle generation complete."
        ]
      }
    },
    {
      "caption": "El CSS final contiene esas reglas.",
      "files": [
        {
          "name": "styles.css",
          "code": "@import 'tailwindcss';"
        }
      ],
      "active": "styles.css",
      "output": {
        "cmd": "grep en dist/",
        "lines": [
          "bg-blue-600",
          "max-w-sm",
          "md\\:p-8"
        ]
      }
    }
  ]
};

export const NGT_WS: LiveCodeConfig = {
  "title": "El dato llega solo",
  "steps": [
    {
      "caption": "El socket es un Observable.",
      "files": [
        {
          "name": "app.ts",
          "code": "toSignal(\n  webSocket<{ precio: number }>('ws://localhost:3002').pipe(map((m) => m.precio)),\n)"
        }
      ],
      "active": "app.ts",
      "output": {
        "cmd": "npx ng serve",
        "lines": [
          "Precio: esperando"
        ]
      }
    },
    {
      "caption": "El servidor envía y la vista cambia.",
      "files": [
        {
          "name": "servidor.mjs",
          "code": "cliente.send(JSON.stringify({ precio }));"
        }
      ],
      "active": "servidor.mjs",
      "output": {
        "cmd": "node servidor.mjs",
        "lines": [
          "escuchando en 3002"
        ]
      }
    }
  ]
};

export const NGT_I18N: LiveCodeConfig = {
  "title": "Una app por idioma",
  "steps": [
    {
      "caption": "Se marcan los textos.",
      "files": [
        {
          "name": "app.ts",
          "code": "<h1 i18n=\"@@titulo\">Catálogo de la tienda</h1>"
        }
      ],
      "active": "app.ts",
      "output": {
        "cmd": "npx ng extract-i18n --output-path src/locale",
        "lines": [
          "Extraction Complete. (Messages: 2)"
        ]
      }
    },
    {
      "caption": "Se compila una copia por idioma.",
      "files": [
        {
          "name": "idioma.mjs",
          "code": "const ingles = { titulo: 'Store catalog', agregar: 'Add to cart' };"
        }
      ],
      "active": "idioma.mjs",
      "output": {
        "cmd": "npx ng build --localize",
        "lines": [
          "dist/i18n/browser/en",
          "dist/i18n/browser/es"
        ]
      }
    }
  ]
};
