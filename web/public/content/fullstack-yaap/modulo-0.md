# Módulo 0: Orientación: el stack YAAP de punta a punta

Este curso es transversal: reúne el **stack real de producción** con el que trabajas —un backend de microservicios en Node.js + TypeScript, pasarelas de pago, un front en React y una app móvil en Flutter, todo desplegado en AWS— y lo enseña como un solo sistema coherente. Varios de sus temas viven también en cursos propios (Docker, Kubernetes, Cloud, Ciberseguridad, Flutter); aquí los conectamos alrededor de un proyecto único.

**Necesitas:** bases de [TypeScript](/curso/java/0) y de [contenedores](/curso/docker/0). No necesitas nada de este curso para empezar: el Módulo 1 arranca desde cero con Node.js.

**Al terminar este módulo podrás:**
- Ubicar cada capa del stack (backend, pagos, front y móvil) en un mapa de arquitectura.
- Entender por qué el sistema se divide en microservicios por dominio.
- Seguir la hoja de ruta de los 10 módulos que vienen.

## Instala el entorno desde cero

Todo el backend corre sobre **Node.js 22 LTS**. Instálalo según tu sistema:

- **Windows:** descarga el instalador `.msi` desde nodejs.org (versión 22 LTS) y acéptalo con las opciones por defecto; incluye `npm`. Verifica en PowerShell con `node -v` y `npm -v`. Alternativa recomendada: `winget install OpenJS.NodeJS.LTS`.
- **macOS:** con Homebrew, `brew install node@22` y luego `brew link node@22`. Sin Homebrew, usa el instalador `.pkg` de nodejs.org. Verifica con `node -v`.
- **Linux (Ubuntu/Debian):** usa NodeSource — `curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -` y después `sudo apt-get install -y nodejs`. Verifica con `node -v`.

En los tres sistemas, añade TypeScript y el ejecutor de desarrollo con `npm i -g typescript tsx`. Para contenedores necesitarás Docker (ver el [curso de Docker](/curso/docker/0)).

## Aprende construyendo

### Tema 1: Orientación: el stack YAAP de punta a punta · Fundamentos · 1 h

El sistema se organiza en **capas** y en **servicios por dominio**. Los clientes (web y móvil) hablan con un conjunto de microservicios a través de un punto de entrada; cada servicio es dueño de su dominio (usuarios, mensajería, pagos, integraciones) y se comunica con los demás por HTTP y por eventos. La persistencia es MongoDB y el bus de eventos es Kafka. Todo corre en contenedores sobre Kubernetes (AWS EKS).

```mermaid
flowchart TD
  subgraph Clientes
    RW["Front React + TS"]
    FL["App Flutter"]
  end
  subgraph Plataforma["AWS EKS (Kubernetes)"]
    GW["Ingress / API Gateway"]
    US["Users / Admins"]
    CO["Couriers"]
    PAY["Digital_Payments"]
    INT["Integraciones (ACL)"]
    SY["Sync_Srv"]
  end
  DB[("MongoDB / DocumentDB")]
  K[["Kafka"]]
  EXT["Pasarelas externas: Bre-B · Mono"]

  RW --> GW
  FL --> GW
  GW --> US
  GW --> CO
  GW --> PAY
  US --> DB
  CO --> DB
  PAY --> DB
  US -. eventos .-> K
  CO -. eventos .-> K
  PAY -. eventos .-> K
  PAY --> INT
  INT --> EXT
  SY --> K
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
  <div class="layer" data-k="gw">② Entrada — Ingress / API Gateway en EKS</div>
  <div class="layer" data-k="svc">③ Microservicios — Users, Couriers, Digital_Payments, Integraciones</div>
  <div class="layer" data-k="dat">④ Datos y eventos — MongoDB + Kafka</div>
  <div class="layer" data-k="ext">⑤ Externos — pasarelas de pago Bre-B y Mono</div>
</div>
<div class="info" id="info"></div>
<script>
  const txt = {
    cli: 'El usuario interactúa aquí. El mismo backend sirve a la web (React) y al móvil (Flutter).',
    gw: 'Un único punto de entrada enruta cada petición al microservicio correcto y aplica seguridad.',
    svc: 'Cada servicio es dueño de su dominio y se despliega por separado; se hablan por HTTP y por eventos.',
    dat: 'MongoDB guarda el estado; Kafka transporta eventos entre servicios (arquitectura orientada a eventos).',
    ext: 'Pagos reales. El patrón Anti-Corruption Layer aísla al sistema de los cambios de cada pasarela.'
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

**Por qué microservicios por dominio y no un monolito:** cada equipo despliega su servicio sin frenar a los demás, un fallo en pagos no tumba la mensajería, y cada dominio escala según su carga. El precio es mayor complejidad operativa (red, observabilidad, consistencia eventual), que es justo lo que aprenderás a manejar.

**Hoja de ruta de los 10 módulos:**

1. **Backend con Node.js + TypeScript** — Express, validación de contratos, manejo centralizado de errores, archivos e imágenes.
2. **Persistencia NoSQL (MongoDB)** — modelado de documentos, agregaciones, soft-delete y conexión productiva a DocumentDB.
3. **Seguridad e identidad** — JWT y refresh tokens, RBAC, OAuth2/OIDC con Keycloak, Helmet y gestión de secretos.
4. **Microservicios y eventos** — diseño por dominio, librerías compartidas (npm privado), Kafka, WebSockets y resiliencia.
5. **Pasarelas de pago** — Digital_Payments con Bre-B y Mono: idempotencia, conciliación, webhooks y el patrón Anti-Corruption Layer.
6. **Testing y calidad** — Jest, Supertest, MongoMemoryServer, cobertura y análisis estático (SonarCloud, Veracode).
7. **Contenedores, AWS y Kubernetes** — Docker multi-arch, EKS (IRSA, HPA, Ingress) y CI/CD con Azure Pipelines.
8. **Observabilidad** — logging estructurado con pino, trazas con OpenTelemetry y APM con Dynatrace.
9. **Frontend React + TypeScript** — Vite, React Router, Redux Toolkit, Formik + Yup y UI empresarial.
10. **Móvil Flutter empresarial** — Clean Architecture, MobX, consumo HTTP con Dio/Retrofit y arquitectura offline-first con ObjectBox.

Cada módulo trae su explicación desde cero, ejemplos con código real y su comprobación, igual que el resto de FaroLab.

## Qué sigue

En el **Módulo 1** levantas el primer servicio backend en Node.js + TypeScript con Express, con validación de contratos y manejo de errores de verdad. Empezamos a construir el stack pieza por pieza.
