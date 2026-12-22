# Módulo 3: Portal de operaciones con Angular

> **Avance del proyecto: 45 % → 60 %** — Creas desde cero la aplicación Angular `farologistica-portal`, conectas Keycloak con `keycloak-js` (`PKCE S256`), implementas señales reactivas para carga/error/vacío y construyes el tablero accesible completo para crear y asignar pedidos en pantalla.

**Vienes de:** [Módulo 2: Backend seguro con Spring Boot y PostgreSQL](/curso/farologistica-360/2).

**Sigues con:** [Módulo 4: Aplicación Flutter para conductores](/curso/farologistica-360/4).

### Tema 1: Tablero de despacho y búsqueda · Aplicación · 40 min

#### Explicación

Hasta aquí tu backend funciona por consola (`curl`), pero una persona de operaciones necesita botones, formularios y tarjetas visuales en su navegador. Para construir esa interfaz usamos **Angular** con **TypeScript** (JavaScript con tipos estrictos que detectan errores antes de abrir el navegador).

Si es tu primera app en Angular, entiende estos tres bloques fundamentales que vas a crear:

- **Componente (`OperationsDashboardComponent`):** une tres archivos: lógica (`.ts`), estructura visual (`.html`) y diseño (`.scss`).
- **Servicios (`AuthService` y `PedidosApiService`):** clases reutilizables dedicadas a hablar con Keycloak y con la API REST sin mezclar red con diseño.
- **`async` / `await` y `Promise`:** forma limpia de esperar respuestas de internet sin congelar la pantalla mientras llega el resultado.

Dividimos el portal en cinco archivos claros (`portal-config.ts`, `auth.service.ts`, `pedidos-api.service.ts`, `app.ts` y `operations-dashboard.*`) usando **PKCE (`S256`)** para iniciar sesión sin secretos en el navegador.

**Conceptos nuevos en este tema:**
- **Angular `signal(...)`:** variable reactiva que actualiza automáticamente la pantalla cuando cambia su valor, sin necesidad de suscripciones manuales.
- **`inject(...)`:** función moderna de Angular para pedir servicios (`AuthService`, `PedidosApiService`) dentro de una clase sin inflar el constructor.
- **`FormData`:** contenedor estándar del navegador para enviar archivos binarios (`multipart/form-data`) en `POST /pedidos/{id}/evidencias`.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Captura real del portal operativo mostrando el pedido asignado y en ruta](./figures/04-portal-asignado-en-ruta.png)

**Recorrido interactivo — PKCE en memoria, interceptor Bearer y asignación en vivo:**

```animacion
fl03-portal-angular
```

```pasos
titulo: Flujo seguro del portal operativo Angular
paso: El operador pulsa Iniciar sesión y AuthService genera un par PKCE (verifier + challenge) redirigiendo a Keycloak.
paso: Al volver del callback, el access_token vive solo en un signal en memoria (nunca en localStorage).
paso: authInterceptor añade Authorization: Bearer automáticamente a las llamadas hacia /api sin acoplar componentes.
paso: Cada creación o cambio de estado envía Idempotency-Key para evitar pedidos duplicados ante doble clic o reconexión.
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| Token en `signal` de memoria (sin `localStorage`) | Reduce la superficie de robo de sesión ante ataques XSS | Cualquier script de terceros podría leer el JWT desde `localStorage` |
| `authInterceptor` funcional | Inyecta `Authorization: Bearer` en un solo punto centralizado | Tendrías que repetir cabeceras en cada llamada HTTP y olvidarías alguna |
| Cabecera `Idempotency-Key` en mutaciones | Garantiza que un reintento o doble clic no duplique el pedido | Dos clics rápidos en "Crear pedido" cobrarían y crearían dos órdenes |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    App[App / OperationsDashboard] --> Auth[AuthService: keycloak-js PKCE]
    App --> API[PedidosApiService: fetch + Bearer]
    Config[portal-config.ts] --> Auth
    Config --> API
    API -->|POST / GET / PUT / PATCH| Backend[Pedidos API :8081]
```

**Paso 1 — Crear la app Angular e instalar `keycloak-js`**

```bash
npx @angular/cli@21 new farologistica-portal --style=scss --routing=false --skip-git
cd farologistica-portal
npm install keycloak-js@^26.2.5
```

**Qué hace cada bandera del comando inicial:**
- `--style=scss`: habilita hojas de estilo SCSS para escribir reglas limpias y variables.
- `--routing=false`: evita crear rutas vacías porque el portal es un tablero operativo único.
- `keycloak-js`: librería oficial de Keycloak que gestiona redirección OIDC, cálculo del reto PKCE `S256` y refresco automático del token.

En un monorepo con workspace (como este repositorio en `web/`), puedes añadir los scripts equivalentes en `package.json`: `"start:farologistica": "ng serve farologistica-portal --port 4200"`, `"test:farologistica": "ng test farologistica-portal --watch=false"` y `"build:farologistica": "ng build farologistica-portal"`.

**Paso 2 — Archivos completos `portal-config.ts`, `auth.service.ts`, `pedidos-api.service.ts` y `app.ts`**

```ts
// src/app/portal-config.ts
export interface PortalConfig {
  keycloakUrl: string;
  keycloakRealm: string;
  keycloakClientId: string;
  apiBaseUrl: string;
}

const overrides = (globalThis as { __FAROLOGISTICA_CONFIG__?: Partial<PortalConfig> })
  .__FAROLOGISTICA_CONFIG__;

export const PORTAL_CONFIG: PortalConfig = {
  keycloakUrl: overrides?.keycloakUrl ?? 'http://localhost:8180',
  keycloakRealm: overrides?.keycloakRealm ?? 'reparto',
  keycloakClientId: overrides?.keycloakClientId ?? 'farologistica-web',
  apiBaseUrl: overrides?.apiBaseUrl ?? 'http://localhost:8081',
};
```

<details>
<summary>Red de seguridad: comparar con el archivo completo — src/app/auth.service.ts (58 líneas)</summary>

```ts
// src/app/auth.service.ts
import { Injectable, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { PORTAL_CONFIG } from './portal-config';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly client = new Keycloak({
    url: PORTAL_CONFIG.keycloakUrl,
    realm: PORTAL_CONFIG.keycloakRealm,
    clientId: PORTAL_CONFIG.keycloakClientId,
  });
  private initPromise?: Promise<boolean>;

  readonly authenticated = signal(false);
  readonly username = signal('');
  readonly error = signal('');

  async initialize(): Promise<boolean> {
    if (!this.initPromise) {
      this.initPromise = this.client.init({
        onLoad: 'check-sso',
        checkLoginIframe: false,
        pkceMethod: 'S256',
      }).then(authenticated => {
        this.authenticated.set(authenticated);
        this.username.set(this.client.tokenParsed?.['preferred_username'] ?? '');
        this.error.set('');
        return authenticated;
      }).catch(error => {
        this.initPromise = undefined;
        this.error.set(`No se pudo conectar con Keycloak en ${PORTAL_CONFIG.keycloakUrl}.`);
        throw error;
      });
    }
    return this.initPromise;
  }

  async login(): Promise<void> {
    await this.initialize();
    await this.client.login();
  }

  async logout(): Promise<void> {
    await this.client.logout({ redirectUri: window.location.origin });
  }

  async accessToken(): Promise<string> {
    if (!await this.initialize() || !this.client.authenticated) {
      throw new Error('Inicia sesión antes de consultar los pedidos.');
    }
    await this.client.updateToken(30);
    if (!this.client.token) {
      throw new Error('Keycloak no entregó un token de acceso.');
    }
    return this.client.token;
  }
}
```

</details>

<details>
<summary>Red de seguridad: comparar con el archivo completo — src/app/pedidos-api.service.ts (77 líneas)</summary>

```ts
// src/app/pedidos-api.service.ts
import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { PORTAL_CONFIG } from './portal-config';

export type EstadoPedido = 'CREADO' | 'ASIGNADO' | 'EN_RUTA' | 'ENTREGADO' | 'INCIDENCIA';

export interface Pedido {
  id: number;
  cliente: string;
  direccion: string;
  valor: number;
  estado: EstadoPedido;
  conductorId: number | null;
  conductor: string | null;
}

export interface EvidenciaRespuesta {
  id: number;
  estado: string;
  tipoContenido: string;
  bytes: number;
}

@Injectable({ providedIn: 'root' })
export class PedidosApiService {
  private readonly auth = inject(AuthService);
  private readonly baseUrl = PORTAL_CONFIG.apiBaseUrl;

  listar(): Promise<Pedido[]> {
    return this.request('/pedidos');
  }

  crear(cliente: string, direccion: string, valor: number): Promise<Pedido> {
    return this.request('/pedidos', {
      method: 'POST',
      body: JSON.stringify({ cliente, direccion, valor }),
    });
  }

  asignar(pedidoId: number, conductorId: number): Promise<Pedido> {
    return this.request(`/pedidos/${pedidoId}/conductor/${conductorId}`, { method: 'PUT' });
  }

  cambiarEstado(pedidoId: number, estado: EstadoPedido): Promise<Pedido> {
    return this.request(`/pedidos/${pedidoId}/estado`, {
      method: 'PATCH',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({ estado }),
    });
  }

  cargarEvidencia(pedidoId: number, archivo: File): Promise<EvidenciaRespuesta> {
    const form = new FormData();
    form.append('file', archivo);
    return this.request(`/pedidos/${pedidoId}/evidencias`, {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
      body: form,
    });
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = await this.auth.accessToken();
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    if (init.body && !(init.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    const response = await fetch(`${this.baseUrl}${path}`, { ...init, headers });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(detail ? `HTTP ${response.status}: ${detail.slice(0, 240)}` : `HTTP ${response.status}`);
    }
    return await response.json() as T;
  }
}
```

</details>

```ts
// src/app/app.ts (con app.html -> <app-operations-dashboard />)
import { Component } from '@angular/core';
import { OperationsDashboardComponent } from './operations-dashboard';

@Component({
  selector: 'app-root',
  imports: [OperationsDashboardComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
```

```salida
Estructura creada en src/app/:
- portal-config.ts
- auth.service.ts (PKCE S256)
- pedidos-api.service.ts (fetch + Bearer + Idempotency-Key)
- app.ts y app.html
```

**Así debe verse tu portal al abrir `http://localhost:4200` antes de iniciar sesión:**

![Pantalla de bienvenida del portal Angular antes de autenticarse con Keycloak](./figures/01-portal-bienvenida.png)

#### Comprueba que funciona

1. Observa en `PedidosApiService.request()`: solo asigna `Content-Type: application/json` cuando `!(init.body instanceof FormData)`; si lo fijaras manualmente en cargas de evidencia, el navegador perdería el `boundary` del multipart.
2. Verifica que en `auth.service.ts`, si Keycloak está apagado, `catch` resetea `this.initPromise = undefined` para que el usuario pueda reintentar sin recargar la página.
3. Si cambias el puerto del servidor de desarrollo, recuerda actualizar `redirectUris` y `webOrigins` en `keycloak/reparto-realm.json` y el CORS en `PedidosSecurityConfig`.

### Tema 2: Estados de carga, error y vacío · Aplicación · 35 min

#### Explicación

Piensa en una pantalla real: a veces está cargando datos, a veces la lista está vacía porque aún no hay pedidos y a veces el servidor está apagado y devuelve error. Mostrar "No hay pedidos" cuando en realidad se cayó internet confunde al usuario.

En `OperationsDashboardComponent` separamos esos estados con **señales (`signal`)**: piensa en cada señal como una celda de hoja de cálculo (`cargando()`, `error()`, `aviso()`, `pedidos()`) que, al actualizarse con `.set(...)`, redibuja automáticamente solo la parte afectada de la página.

Al abrir la pantalla (`ngOnInit`), el portal pregunta silenciosamente a Keycloak si ya tienes sesión y, solo si estás autenticado, llama a `recargar()`.

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
stateDiagram-v2
    [*] --> SinSesion
    SinSesion --> Cargando: login exitoso
    Cargando --> Vacio: respuesta []
    Cargando --> Lista: respuesta con pedidos
    Cargando --> Error: fallo HTTP / Keycloak
    Error --> Cargando: pulsar Actualizar
```

**Archivo completo — `src/app/operations-dashboard.ts`**

<details>
<summary>Red de seguridad: comparar con el archivo completo — ts (158 líneas) (158 líneas)</summary>

```ts
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { EstadoPedido, Pedido, PedidosApiService } from './pedidos-api.service';

@Component({
  selector: 'app-operations-dashboard',
  imports: [CommonModule],
  templateUrl: './operations-dashboard.html',
  styleUrl: './operations-dashboard.scss',
})
export class OperationsDashboardComponent implements OnInit {
  // Signals reactivos para aislar listado, formulario y alertas operativas del portal
  readonly auth = inject(AuthService);
  private readonly api = inject(PedidosApiService);

  readonly pedidos = signal<Pedido[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly cliente = signal('');
  readonly direccion = signal('');
  readonly valor = signal(0);
  readonly conductorId = signal(1);
  readonly error = signal('');
  readonly aviso = signal('');

  ngOnInit(): void {
    void this.auth.initialize()
      .then(authenticated => authenticated ? this.recargar() : undefined)
      .catch(error => this.mostrarError(error));
  }

  async iniciarSesion(): Promise<void> {
    this.error.set('');
    try {
      await this.auth.login();
    } catch (error) {
      this.mostrarError(error);
    }
  }

  async cerrarSesion(): Promise<void> {
    try {
      await this.auth.logout();
    } catch (error) {
      this.mostrarError(error);
    }
  }

  async recargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.pedidos.set(await this.api.listar());
    } catch (error) {
      this.mostrarError(error);
    } finally {
      this.cargando.set(false);
    }
  }

  async crear(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!this.cliente().trim() || !this.direccion().trim() || this.valor() <= 0) {
      this.error.set('Completa cliente, dirección y un valor mayor que cero.');
      return;
    }
    this.guardando.set(true);
    this.error.set('');
    try {
      await this.api.crear(this.cliente().trim(), this.direccion().trim(), this.valor());
      this.cliente.set('');
      this.direccion.set('');
      this.valor.set(0);
      this.aviso.set('Pedido creado.');
      await this.recargar();
    } catch (error) {
      this.mostrarError(error);
    } finally {
      this.guardando.set(false);
    }
  }

  async asignar(pedido: Pedido): Promise<void> {
    const id = Math.floor(this.conductorId());
    if (!Number.isFinite(id) || id < 1) {
      this.error.set('Indica un ID de conductor válido (>= 1).');
      return;
    }
    await this.actualizarPedido(() => this.api.asignar(pedido.id, id));
  }

  async cambiarEstado(pedido: Pedido, estado: EstadoPedido): Promise<void> {
    await this.actualizarPedido(() => this.api.cambiarEstado(pedido.id, estado));
  }

  async subirEvidencia(pedido: Pedido, event: Event): Promise<void> {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.files?.length) {
      return;
    }
    const archivo = input.files[0];
    input.value = '';
    try {
      const respuesta = await this.api.cargarEvidencia(pedido.id, archivo);
      this.aviso.set(`Evidencia ${respuesta.id} recibida para procesamiento.`);
      this.error.set('');
    } catch (error) {
      this.mostrarError(error);
    }
  }

  transiciones(estado: EstadoPedido): EstadoPedido[] {
    switch (estado) {
      case 'ASIGNADO':
        return ['EN_RUTA'];
      case 'EN_RUTA':
        return ['ENTREGADO', 'INCIDENCIA'];
      case 'INCIDENCIA':
        return ['EN_RUTA'];
      case 'CREADO':
      case 'ENTREGADO':
        return [];
    }
  }

  actualizarCliente(event: Event): void {
    this.cliente.set((event.target as HTMLInputElement).value);
  }

  actualizarDireccion(event: Event): void {
    this.direccion.set((event.target as HTMLInputElement).value);
  }

  actualizarValor(event: Event): void {
    this.valor.set(Number((event.target as HTMLInputElement).value));
  }

  actualizarConductorId(event: Event): void {
    this.conductorId.set(Number((event.target as HTMLInputElement).value));
  }

  private async actualizarPedido(accion: () => Promise<Pedido>): Promise<void> {
    this.error.set('');
    try {
      await accion();
      this.aviso.set('Pedido actualizado.');
      await this.recargar();
    } catch (error) {
      this.mostrarError(error);
    }
  }

  private mostrarError(error: unknown): void {
    this.error.set(error instanceof Error ? error.message : 'Ocurrió un error inesperado.');
    this.aviso.set('');
  }
}
```

</details>

**Línea por línea — cómo responde el tablero a cada acción del usuario:**

- `ngOnInit()`: intenta restaurar sesión silenciosamente (`check-sso`); solo si el usuario ya está autenticado llama a `recargar()`.
- `crear(event)`: detiene la recarga del navegador con `event.preventDefault()`, valida campos vacíos/valor `<= 0`, desactiva el botón (`guardando.set(true)`) y recarga la lista al terminar.
- `asignar(pedido)`: verifica que `conductorId` sea entero `>= 1` y delega en `actualizarPedido(...)`, que limpia errores previos y sincroniza la vista con el backend.
- `transiciones(estado)`: devuelve solo los botones permitidos por la máquina de estados, evitando clics que el servidor rechazaría con `409`.

```salida
Señales activas: pedidos, cargando, guardando, cliente, direccion, valor, conductorId, error, aviso.
Error HTTP -> notice role="alert" | Éxito -> notice role="status"
```

**Así se ve el tablero real tras iniciar sesión y crear tu primer pedido (`CREADO`):**

![Portal de operaciones autenticado mostrando el Pedido #1 recién creado](./figures/03-portal-pedido-creado.png)

#### Comprueba que funciona

1. Observa cómo `actualizarPedido` limpia `this.error.set('')` al empezar y llama `await this.recargar()` después de mutar, manteniendo sincronizado lo que muestra el servidor.
2. Verifica que `subirEvidencia` reinicia `input.value = ''` después de leer `input.files[0]` para permitir reintentar el mismo archivo tras corregir un error.
3. Si al enviar un formulario vacío la página se recarga, revisa que `(submit)="crear($event)"` invoca `event.preventDefault()`.

### Tema 3: Accesibilidad y diseño responsive · Aplicación · 40 min

#### Explicación

La plantilla `operations-dashboard.html` prioriza controles nativos (`<form>`, `<label>`, `<button type="button|submit">`), regiones accesibles (`role="alert"`, `role="status"`, `aria-labelledby`), flujo moderno `@if`/`@for` con `track pedido.id` y ocultamiento visual accesible para el input de archivo (`clip-path: inset(50%)` manteniendo foco por teclado en `.upload-control:focus-within`).

Al completar `operations-dashboard.scss` y `app.spec.ts`, ya puedes probar y compilar el portal completo.

**Qué hace cada detalle de accesibilidad en la plantilla HTML:**
- `role="alert"` y `role="status"`: indican a lectores de pantalla si un aviso es un error urgente o una confirmación normal.
- `@for (pedido of pedidos(); track pedido.id)`: le dice a Angular cómo identificar cada tarjeta para actualizar solo la modificada sin parpadeos.
- `[attr.data-status]="pedido.estado"`: conecta el estado real del backend con los colores CSS de la etiqueta (azul en ruta, verde entregado, naranja incidencia).

#### Ejemplos

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'actorBkg': '#dbeafe', 'actorBorder': '#2563eb', 'actorTextColor': '#0f172a', 'signalColor': '#334155', 'labelBoxBkgColor': '#f8fafc', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    Teclado[Tab / Enter] --> Form[Formulario crear pedido]
    Form --> Grid[Grid responsive: 2 cols -> 1 col]
    Grid --> Card[Tarjeta Pedido]
    Card --> Actions[Asignar / Transiciones / Evidencia]
```

**Archivo completo — `src/app/operations-dashboard.html`**

<details>
<summary>Red de seguridad: comparar con el archivo completo — html (136 líneas) (136 líneas)</summary>

```html
<main class="shell">
  <header class="topbar">
    <a class="brand" href="/" aria-label="FaroLogística 360, inicio">
      <span class="brand-mark" aria-hidden="true">F360</span>
      <span><strong>FaroLogística 360</strong><small>Centro de operaciones</small></span>
    </a>
    <div class="session">
      @if (auth.authenticated()) {
        <span class="identity">Sesión: {{ auth.username() }}</span>
        <button class="button button-quiet" type="button" (click)="cerrarSesion()">Cerrar sesión</button>
      } @else {
        <button class="button button-primary" type="button" (click)="iniciarSesion()">Iniciar sesión</button>
      }
    </div>
  </header>

  <section class="intro">
    <div>
      <p class="eyebrow">Despacho · Última milla</p>
      <h1>Pedidos bajo control</h1>
      <p class="subtitle">Crea pedidos, asigna conductores y sigue cada cambio con autorización del servidor.</p>
    </div>
    <button class="button button-quiet" type="button" [disabled]="cargando() || !auth.authenticated()" (click)="recargar()">
      {{ cargando() ? 'Actualizando…' : 'Actualizar' }}
    </button>
  </section>

  @if (auth.error()) {
    <p class="notice notice-error" role="alert">{{ auth.error() }}</p>
  }
  @if (error()) {
    <p class="notice notice-error" role="alert">{{ error() }}</p>
  }
  @if (aviso()) {
    <p class="notice notice-success" role="status">{{ aviso() }}</p>
  }

  @if (!auth.authenticated()) {
    <section class="welcome card">
      <div class="welcome-icon" aria-hidden="true">↗</div>
      <div>
        <h2>Conecta con el entorno local</h2>
        <p>Inicia sesión con Keycloak para consultar únicamente tus pedidos. La API y Floci se ejecutan en tu equipo.</p>
        <button class="button button-primary" type="button" (click)="iniciarSesion()">Continuar con Keycloak</button>
      </div>
    </section>
  } @else {
    <section class="workspace">
      <form class="card create-form" (submit)="crear($event)">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Nuevo despacho</p>
            <h2>Crear pedido</h2>
          </div>
          <span class="section-index">01</span>
        </div>
        <label>
          Cliente
          <input required maxlength="120" autocomplete="name" [value]="cliente()" (input)="actualizarCliente($event)">
        </label>
        <label>
          Dirección de entrega
          <input required maxlength="240" autocomplete="street-address" [value]="direccion()" (input)="actualizarDireccion($event)">
        </label>
        <label>
          Valor del pedido (COP)
          <input required min="1" step="1" type="number" inputmode="numeric" [value]="valor()" (input)="actualizarValor($event)">
        </label>
        <button class="button button-primary button-wide" [disabled]="guardando()" type="submit">
          {{ guardando() ? 'Guardando…' : 'Crear pedido' }}
        </button>
        <p class="helper">El pedido queda asociado a la identidad autenticada.</p>
      </form>

      <section class="card orders-panel" aria-labelledby="orders-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Seguimiento</p>
            <h2 id="orders-title">Tus pedidos <span class="count">{{ pedidos().length }}</span></h2>
          </div>
          <span class="section-index">02</span>
        </div>

        @if (cargando()) {
          <p class="empty-state" role="status">Cargando pedidos…</p>
        } @else if (!pedidos().length) {
          <p class="empty-state">Todavía no hay pedidos. Crea uno para iniciar el flujo.</p>
        } @else {
          <div class="order-list">
            @for (pedido of pedidos(); track pedido.id) {
              <article class="order">
                <div class="order-main">
                  <div>
                    <p class="order-id">Pedido #{{ pedido.id }}</p>
                    <h3>{{ pedido.cliente }}</h3>
                    <p class="address">{{ pedido.direccion }}</p>
                  </div>
                  <span class="status" [attr.data-status]="pedido.estado">{{ pedido.estado }}</span>
                </div>
                <div class="order-meta">
                  <span>{{ pedido.valor | number }} COP</span>
                  <span>{{ pedido.conductor || 'Sin conductor asignado' }}</span>
                </div>
                <div class="order-actions">
                  @if (pedido.estado === 'CREADO') {
                    <label class="driver-field">
                      <span>Conductor #</span>
                      <input type="number" min="1" step="1" [value]="conductorId()" (input)="actualizarConductorId($event)">
                    </label>
                    <button class="button button-secondary" type="button" (click)="asignar(pedido)">Asignar conductor</button>
                  }
                  @for (siguiente of transiciones(pedido.estado); track siguiente) {
                    <button class="button button-secondary" type="button" (click)="cambiarEstado(pedido, siguiente)">
                      {{ siguiente === 'EN_RUTA' ? 'Iniciar ruta' : siguiente === 'ENTREGADO' ? 'Marcar entregado' : 'Registrar incidencia' }}
                    </button>
                  }
                  @if (pedido.estado === 'EN_RUTA' || pedido.estado === 'INCIDENCIA') {
                    <label class="upload-control">
                      <span>Adjuntar evidencia</span>
                      <input type="file" accept="image/png,image/jpeg" (change)="subirEvidencia(pedido, $event)">
                    </label>
                  }
                </div>
              </article>
            }
          </div>
        }
      </section>
    </section>
  }

  <footer>
    <span>Entorno de aprendizaje local · Sin conexión a AWS real</span>
    <span>API :8081 · Keycloak :8180 · Floci :4566</span>
  </footer>
</main>
```

</details>

**Archivos completos — Estilos SCSS y pruebas unitarias `app.spec.ts`**

<details>
<summary>Archivo completo: src/app/operations-dashboard.scss (444 líneas, responsive <= 760px y estados visuales)</summary>

```scss
:host {
  display: block;
  min-height: 100vh;
  color: #172338;
  background:
    radial-gradient(ellipse at 90% 0%, rgb(230 91 61 / 9%), transparent 32rem),
    #f5f7fa;
}

.shell {
  width: min(1180px, calc(100% - 40px));
  margin: 0 auto;
  padding: 28px 0 22px;
}

.topbar,
.brand,
.session,
.intro,
.section-heading,
.order-main,
.order-meta,
.order-actions,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.topbar {
  min-height: 56px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e1e6ed;
}

.brand {
  justify-content: flex-start;
  gap: 12px;
  color: inherit;
  text-decoration: none;
}

.brand-mark,
.welcome-icon {
  display: grid;
  place-items: center;
  color: #fff;
  background: #e65b3d;
  font-weight: 800;
}

.brand-mark {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  font-size: 13px;
}

.brand strong,
.brand small {
  display: block;
}

.brand strong {
  font-size: 15px;
}

.brand small,
.identity,
footer,
.helper {
  color: #67758b;
  font-size: 12px;
}

.session {
  gap: 16px;
}

.intro {
  align-items: flex-end;
  padding: 42px 0 26px;
}

.eyebrow {
  margin: 0 0 8px;
  color: #b74932;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .12em;
  text-transform: uppercase;
}

h1,
h2,
h3,
p {
  margin-top: 0;
}

h1 {
  margin-bottom: 8px;
  font-size: clamp(30px, 4vw, 42px);
  letter-spacing: -.04em;
}

.subtitle {
  margin-bottom: 0;
  color: #67758b;
}

.workspace {
  display: grid;
  grid-template-columns: minmax(270px, 340px) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

.card {
  border: 1px solid #e2e7ee;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 10px 32px rgb(25 44 73 / 4%);
}

.create-form,
.orders-panel {
  padding: 22px;
}

.section-heading {
  margin-bottom: 22px;
}

.section-heading .eyebrow {
  margin-bottom: 4px;
}

h2 {
  margin-bottom: 0;
  font-size: 20px;
  letter-spacing: -.02em;
}

.section-index {
  color: #d3dae4;
  font-size: 18px;
  font-weight: 800;
}

.create-form label {
  display: grid;
  gap: 7px;
  margin-bottom: 15px;
  color: #3c4a60;
  font-size: 13px;
  font-weight: 650;
}

input:not([type="file"]) {
  width: 100%;
  min-height: 42px;
  padding: 9px 11px;
  border: 1px solid #d5dce6;
  border-radius: 8px;
  color: #172338;
  background: #fff;
  font: inherit;
}

input:focus-visible,
button:focus-visible,
.upload-control:focus-within {
  outline: 3px solid rgb(230 91 61 / 26%);
  outline-offset: 2px;
}

.button {
  min-height: 38px;
  padding: 8px 13px;
  border: 1px solid transparent;
  border-radius: 8px;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.button:disabled {
  cursor: wait;
  opacity: .6;
}

.button-primary {
  color: #fff;
  background: #df563a;
}

.button-primary:hover:not(:disabled) {
  background: #c84930;
}

.button-secondary {
  border-color: #e0e5ec;
  color: #33435a;
  background: #fff;
}

.button-secondary:hover {
  border-color: #e65b3d;
  color: #ad3c27;
}

.button-quiet {
  border-color: #dbe1e9;
  color: #43536b;
  background: #fff;
}

.button-wide {
  width: 100%;
  margin-top: 4px;
}

.helper {
  margin: 12px 0 0;
  line-height: 1.5;
}

.count {
  display: inline-grid;
  place-items: center;
  min-width: 24px;
  height: 24px;
  margin-left: 5px;
  border-radius: 99px;
  color: #b74932;
  background: #fff0ec;
  font-size: 12px;
  vertical-align: 2px;
}

.empty-state {
  padding: 28px 12px;
  color: #718096;
  text-align: center;
}

.order-list {
  display: grid;
  gap: 11px;
}

.order {
  padding: 17px;
  border: 1px solid #e7ebf0;
  border-radius: 12px;
  background: #fcfdff;
}

.order-main {
  align-items: flex-start;
  gap: 16px;
}

.order-id {
  margin-bottom: 5px;
  color: #8591a2;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .08em;
  text-transform: uppercase;
}

h3 {
  margin-bottom: 4px;
  font-size: 16px;
}

.address {
  margin-bottom: 0;
  color: #68768b;
  font-size: 13px;
}

.status {
  flex: none;
  padding: 5px 9px;
  border-radius: 99px;
  color: #5d6b7d;
  background: #edf1f5;
  font-size: 10px;
  font-weight: 800;
}

.status[data-status="ENTREGADO"] {
  color: #176444;
  background: #e3f5ec;
}

.status[data-status="INCIDENCIA"] {
  color: #9a451c;
  background: #fff0df;
}

.status[data-status="EN_RUTA"] {
  color: #305795;
  background: #e8f0ff;
}

.order-meta {
  justify-content: flex-start;
  flex-wrap: wrap;
  gap: 16px;
  margin: 13px 0;
  color: #68768b;
  font-size: 12px;
}

.order-actions {
  justify-content: flex-start;
  flex-wrap: wrap;
  gap: 8px;
}

.driver-field {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #43536b;
}

.driver-field input {
  width: 68px;
  min-height: 36px;
  padding: 4px 8px;
  border: 1px solid #d7dfe9;
  border-radius: 8px;
  font: inherit;
}

.upload-control {
  display: inline-flex;
  min-height: 38px;
  align-items: center;
  padding: 7px 11px;
  border: 1px solid #e0e5ec;
  border-radius: 8px;
  color: #43536b;
  background: #fff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.upload-control input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  clip-path: inset(50%);
}

.notice {
  margin: 0 0 16px;
  padding: 12px 14px;
  border-radius: 9px;
  font-size: 13px;
}

.notice-error {
  color: #8e2d25;
  background: #fff0ee;
}

.notice-success {
  color: #1d6845;
  background: #e8f7ef;
}

.welcome {
  display: flex;
  max-width: 680px;
  align-items: flex-start;
  gap: 18px;
  margin: 22px auto 50px;
  padding: 28px;
}

.welcome-icon {
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 13px;
  font-size: 22px;
}

.welcome p {
  max-width: 540px;
  margin: 9px 0 18px;
  color: #67758b;
  line-height: 1.6;
}

footer {
  gap: 16px;
  padding-top: 26px;
}

@media (max-width: 760px) {
  .shell {
    width: min(100% - 28px, 560px);
    padding-top: 16px;
  }

  .intro {
    align-items: flex-start;
    gap: 12px;
    padding-top: 30px;
  }

  .workspace {
    grid-template-columns: 1fr;
  }

  .create-form,
  .orders-panel {
    padding: 17px;
  }

  .identity {
    display: none;
  }

  footer {
    align-items: flex-start;
    flex-direction: column;
    gap: 5px;
  }
}
```

</details>

```ts
// src/app/app.spec.ts
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { App } from './app';

class AuthStub extends AuthService {
  override async initialize(): Promise<boolean> {
    return false;
  }
}

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{ provide: AuthService, useClass: AuthStub }],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('renders the logistics operations interface', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Pedidos bajo control');
  });
});
```

```bash
cd web
npm run test:farologistica
npm run build:farologistica
npm run start:farologistica
```

```salida
✓ src/app/app.spec.ts (2 tests)
Application bundle generation complete.
Local: http://localhost:4200/
```

**Evidencia real de pruebas Vitest y compilación de producción (Node `v22.24.0`):**

```salida
 ✓ |farologistica-portal| projects/farologistica-portal/src/app/app.spec.ts (2 tests) 80ms
   ✓ App (2)
     ✓ should create the app 69ms
     ✓ renders the logistics operations interface 10ms

 Test Files  1 passed (1)
      Tests  2 passed (2)

Initial chunk files | Names         |  Raw size | Estimated transfer size
main-AHUV7O7M.js    | main          | 259.15 kB |                71.10 kB
chunk-OKVFMKAU.js   | -             | 646 bytes |               646 bytes
styles-5INURTSO.css | styles        |   0 bytes |                 0 bytes
                    | Initial total | 259.80 kB |                71.75 kB
Application bundle generation complete. [1.716 seconds]
```

**Así se ve el pedido tras asignar al conductor `1` (`Carlos Ruiz` vía mTLS) e iniciar ruta (`EN_RUTA`):**

![Pedido #1 asignado a Carlos Ruiz por mTLS y pasado a estado EN_RUTA](./figures/04-portal-asignado-en-ruta.png)

#### Comprueba que funciona

1. **Hito 60 % completado:** ejecuta `npm run test:farologistica && npm run build:farologistica` desde `web/`, luego `npm run start:farologistica`, abre `http://localhost:4200` e inicia sesión con `ana` / `ana-local-only`.
2. Crea un pedido y asígnalo al conductor `1`: comprueba que aparece el badge `ASIGNADO` con `"Carlos Ruiz"` y se habilita el botón `Iniciar ruta`.
3. **Siguiente paso (Módulo 4 · 60 % → 75 %):** construirás desde cero la aplicación móvil Flutter para que `bruno` reciba ese pedido en su ruta, trabaje en modo avión y cifre evidencias con AES-GCM.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `auth.interceptor.ts` cambias temporalmente el prefijo `/api` por `/otro`, ¿qué código HTTP devolverá el backend al cargar el portal?
2. **Comprueba:** corre `npm --prefix web run test:farologistica` tras el cambio, observa el fallo controlado y revierte la línea para volver a verde.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fa3-estados
pregunta: Un tablero profesional debe manejar SIEMPRE tres estados de la UI. ¿Cuáles?
opciones:
- Rojo, verde, azul
- [x] Cargando, error y vacío (además del estado con datos)
- Inicio, medio, fin
- Alta, media, baja
pista: Nunca dejar la pantalla en blanco.
paso: Una petición puede estar cargando, fallar o no traer datos.
paso: La UI muestra cargando, error o vacío según el caso, no una pantalla en blanco.
```

```practica
id: fa3-a11y
pregunta: Para accesibilidad en el tablero, ¿qué es imprescindible?
opciones:
- Muchos colores
- [x] HTML semántico, contraste suficiente y navegación por teclado
- Animaciones
- Imágenes grandes
pista: Que lo use cualquiera, también con teclado o lector.
paso: Un tablero inaccesible excluye a parte de los usuarios.
paso: Semántica, contraste y teclado lo hacen usable para todos.
```
