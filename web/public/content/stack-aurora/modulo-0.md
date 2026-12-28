# Módulo 0: Orientación: el stack Aurora de punta a punta

**Sigues con:** [Módulo 1: Backend con Node.js + TypeScript](/curso/stack-aurora/1).

Este curso es transversal: reúne un **stack de producción moderno** —un backend de microservicios en Node.js + TypeScript, pasarelas de pago, un front en React y una app móvil en Flutter, desplegado en Kubernetes— y lo enseña como un solo sistema coherente alrededor de un proyecto ficticio: **Aurora**. Varios de sus temas viven también en cursos propios (Docker, Kubernetes, Cloud, Ciberseguridad, Flutter); aquí los conectamos en un único hilo.

**Necesitas:** bases de [TypeScript](/curso/angular/0) y de [contenedores](/curso/docker/0). No necesitas nada de este curso para empezar: el Módulo 1 arranca desde cero con Node.js.

**Al terminar este módulo podrás:**
- Ubicar cada capa del stack (backend, pagos, front y móvil) en un mapa de arquitectura.
- Entender por qué el sistema se divide en microservicios por dominio.
- Seguir la hoja de ruta de los módulos que vienen.


![Arquitectura de capas del Stack Aurora](/content/figures/editorial/stack-aurora-capas.svg)

Observa cómo React y Flutter consumen el mismo backend Node/TS respaldado por caché Redis, MongoDB y eventos Kafka.

## Instala el entorno desde cero

Todo el backend corre sobre **Node.js 22 LTS**. Instálalo según tu sistema:

- **Windows:** descarga el instalador `.msi` desde nodejs.org (versión 22 LTS) y acéptalo con las opciones por defecto; incluye `npm`. Verifica en PowerShell con `node -v` y `npm -v`. No uses `winget install OpenJS.NodeJS.LTS` para este curso: instala la LTS más reciente (la 26 en diciembre de 2026), no la 22.
- **macOS:** con Homebrew, `brew install node@22` y luego `brew link node@22`. Sin Homebrew, usa el instalador `.pkg` de nodejs.org. Verifica con `node -v`.
- **Linux (Ubuntu/Debian):** usa NodeSource — `curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -` y después `sudo apt-get install -y nodejs`. Verifica con `node -v`.

No instales nada más de forma global: cada capítulo trae su `package.json` con TypeScript y sus librerías. Desde el módulo 2 necesitarás Docker ([curso de Docker](/curso/docker/0)) y en el 11, Flutter ([curso de Flutter](/curso/flutter/0)).

## Aprende construyendo

### Tema 1: Orientación: el stack Aurora de punta a punta · Fundamentos · 1 h

El sistema se organiza en **capas** y en **servicios por dominio**. Los clientes (web y móvil) hablan con un conjunto de microservicios a través de un punto de entrada; cada servicio es dueño de su dominio (usuarios, pedidos, pagos, integraciones) y se comunica con los demás por HTTP y por eventos. La persistencia es MongoDB y el bus de eventos es Kafka. Todo corre en contenedores sobre Kubernetes.

```mermaid
flowchart TD
  subgraph Clientes
    RW["Front React + TS"]
    FL["App Flutter"]
  end
  subgraph Plataforma["Kubernetes"]
    GW["Ingress / API Gateway"]
    US["Usuarios"]
    PE["Pedidos"]
    PAY["Pagos"]
    INT["Integraciones (ACL)"]
  end
  DB[("MongoDB")]
  K[["Kafka"]]
  EXT["Pasarela de pago AuroraPay (ficticia)"]

  RW --> GW
  FL --> GW
  GW --> US
  GW --> PE
  GW --> PAY
  US --> DB
  PE --> DB
  PAY --> DB
  US -. eventos .-> K
  PE -. eventos .-> K
  PAY -. eventos .-> K
  PAY --> INT
  INT --> EXT
```

Explora cada capa del stack (haz clic en una capa para ver qué hace):

```preview
<style>
  .stack { display: flex; flex-direction: column; gap: 6px; }
  .layer { padding: 10px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--card); color: var(--fg); cursor: pointer; font-size: 13px; }
  .layer.on { background: var(--accent); color: #fff; border-color: transparent; }
  .info { margin-top: 10px; padding: 10px 12px; border: 1px dashed var(--border); border-radius: 8px; font-size: 13px; color: var(--fg); min-height: 42px; }
</style>
<div class="stack" id="stack">
  <div class="layer on" data-k="cli">① Clientes — React (web) y Flutter (móvil)</div>
  <div class="layer" data-k="gw">② Entrada — Ingress / API Gateway</div>
  <div class="layer" data-k="svc">③ Microservicios — Usuarios, Pedidos, Pagos, Integraciones</div>
  <div class="layer" data-k="dat">④ Datos y eventos — MongoDB + Kafka</div>
  <div class="layer" data-k="ext">⑤ Externos — pasarela de pago AuroraPay (ficticia)</div>
</div>
<div class="info" id="info"></div>
<script>
  const txt = {
    cli: 'El usuario interactúa aquí. El mismo backend sirve a la web (React) y al móvil (Flutter).',
    gw: 'Un único punto de entrada enruta cada petición al microservicio correcto y aplica seguridad.',
    svc: 'Cada servicio es dueño de su dominio y se despliega por separado; se hablan por HTTP y por eventos.',
    dat: 'MongoDB guarda el estado; Kafka transporta eventos entre servicios (arquitectura orientada a eventos).',
    ext: 'Pagos simulados con una pasarela ficticia. El patrón Anti-Corruption Layer aísla al sistema de sus cambios.'
  };
  const info = document.getElementById('info');
  info.textContent = txt.cli;
  document.getElementById('stack').onclick = (e) => {
    const l = e.target.closest('.layer'); if (!l) return;
    document.querySelectorAll('#stack .layer').forEach(x => x.classList.toggle('on', x === l));
    info.textContent = txt[l.dataset.k];
  };
</script>
```

**Por qué microservicios por dominio y no un monolito:** cada equipo despliega su servicio sin frenar a los demás, un fallo en pagos no tumba los pedidos, y cada dominio escala según su carga. El precio es mayor complejidad operativa (red, observabilidad, consistencia eventual), que es justo lo que aprenderás a manejar.

**Hoja de ruta:**

1. **Backend con Node.js + TypeScript**: Express, validación de datos y errores centralizados.
2. **MongoDB**: esquemas con Mongoose, agregaciones, índices y borrado lógico.
3. **Seguridad**: tokens JWT, roles, Helmet y secretos.
4. **Microservicios**: dos servicios por HTTP, reintentos y capa anticorrupción.
5. **Eventos y tiempo real**: eventos, Kafka y WebSockets.
6. **Pagos**: idempotencia, webhooks firmados y conciliación.
7. **Pruebas**: unitarias, de integración y cobertura.
8. **Contenedores**: Docker, configuración por entorno y Kubernetes.
9. **Observabilidad**: logs, métricas y trazas por petición.
10. **React**: componentes, Redux Toolkit y consumo de la API.
11. **Flutter**: widgets, capas, estado y uso sin conexión.

Cada módulo trae su explicación desde cero, ejemplos con código real y su comprobación, igual que el resto de FaroLab.

## Qué sigue

En el **Módulo 1** levantas el primer servicio backend en Node.js + TypeScript con Express, con validación de contratos y manejo de errores de verdad. Empezamos a construir el stack pieza por pieza.

## Autoevaluación del capítulo

```practica
id: sa0-stack
pregunta: El stack transversal Aurora combina tres capas. ¿Cuál es el backend?
opciones:
- React
- [x] Node.js con TypeScript (servicios y API)
- Flutter
- CSS
pista: React es web; Flutter es móvil.
paso: La web usa React y el móvil Flutter.
paso: El backend que sirve a ambos es Node.js con TypeScript.
```

```practica
id: sa0-fullstack
pregunta: ¿Qué significa que Aurora sea un stack "fullstack"?
opciones:
- Solo frontend
- [x] Cubre de extremo a extremo: backend, base de datos, web y móvil
- Solo base de datos
- Solo pruebas
pista: De la base de datos a la pantalla.
paso: Un stack fullstack abarca todas las capas.
paso: Aurora va del backend y la BD hasta la web (React) y el móvil (Flutter).
```
