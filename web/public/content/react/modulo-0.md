# Módulo 0: Orientación e instalación

**Sigues con:** [Módulo 1: Componentes y JSX](/curso/react/1).

Bienvenido a **React**, la librería más usada para construir interfaces web. Si vienes del curso de Angular, muchas ideas te sonarán —componentes, estado, consumo de API—, pero React es más pequeño y flexible: es una **librería** de UI, no un framework completo. Este curso te lleva de cero a experto: componentes, estado, efectos, Redux Toolkit, rutas y testing, todo con código ejecutado de verdad.

## Instala el entorno desde cero

React se arranca con **Vite**, que crea y sirve el proyecto. Solo necesitas Node.js:

- **Windows:** instala Node.js 22 LTS desde nodejs.org (el instalador `.msi`). Abre PowerShell y verifica con `node --version`.
- **macOS:** con Homebrew, `brew install node`; o descarga el instalador de nodejs.org. Verifica con `node --version`.
- **Linux (Ubuntu/Debian):** usa nvm (`curl ... | bash`, luego `nvm install 22`) o el paquete de tu distro. Verifica con `node --version`.
- **Crear el proyecto (cualquier sistema):** `npm create vite@latest tienda-react -- --template react`, luego `cd tienda-react`, `npm install` y `npm run dev`. Abre el enlace que muestra (por defecto `http://localhost:5173`).

Si el navegador muestra la página de bienvenida de Vite, ya estás listo. Si `npm run dev` falla, borra `node_modules` y `package-lock.json` y reinstala con `npm install`.

## React y Angular, lado a lado

```preview
<style>
  .fila { display: flex; gap: 8px; }
  .caja { flex: 1; padding: 10px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--card); color: var(--fg); cursor: pointer; font-size: 13px; }
  .caja.on { background: var(--accent); color: #fff; border-color: transparent; }
  .info { margin-top: 10px; padding: 10px 12px; border: 1px dashed var(--border); border-radius: 8px; font-size: 13px; color: var(--fg); min-height: 48px; }
</style>
<div class="fila" id="fila">
  <div class="caja on" data-k="react">React (librería)</div>
  <div class="caja" data-k="angular">Angular (framework)</div>
</div>
<div class="info" id="info"></div>
<script>
  const txt = {
    react: 'Librería de UI. Tú eliges el router, el estado global, el fetch. Componentes como funciones + JSX. Más pequeño y flexible.',
    angular: 'Framework completo con router, formularios, inyección de dependencias y HttpClient incluidos. Más opinado y estructurado.'
  };
  const info = document.getElementById('info');
  info.textContent = txt.react;
  document.getElementById('fila').onclick = (e) => {
    const c = e.target.closest('.caja'); if (!c) return;
    document.querySelectorAll('#fila .caja').forEach(x => x.classList.toggle('on', x === c));
    info.textContent = txt[c.dataset.k];
  };
</script>
```

## Aprende construyendo

### Tema 1: Orientación: React y el modelo de componentes · Fundamentos · 1 h

La idea central de React es la **interfaz como función de los datos**: describes cómo se ve tu UI para un estado dado, y cuando el estado cambia, React recalcula y actualiza solo lo que cambió en la pantalla. No manipulas el DOM a mano; declaras el resultado y React se encarga.

La unidad es el **componente**: una función que recibe datos (props) y devuelve lo que se debe pintar, escrito en **JSX** (una sintaxis que mezcla marcado tipo HTML con JavaScript). Compones componentes pequeños dentro de otros para armar pantallas completas, igual que en Angular compones componentes, pero sin plantillas separadas ni decoradores.

A diferencia de Angular, que trae router, formularios e inyección de dependencias de fábrica, React es solo la capa de UI: el enrutado (React Router), el estado global (Redux Toolkit) y demás los eliges tú. Eso lo hace más ligero y flexible, a cambio de tomar más decisiones. La hoja de ruta: componentes y JSX (M1), estado y eventos (M2), listas (M3), efectos y datos (M4), estado global con Redux (M5), rutas y formularios (M6), y rendimiento, testing y proyecto (M7).

## Qué sigue

En el **Módulo 1** escribes tu primer componente con JSX y aprendes a pasarle datos con props.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: re0-libreria
pregunta: ¿Por qué se dice que React es una librería y no un framework completo como Angular?
opciones:
- Porque es más lento
- [x] Porque resuelve la UI; el router, el estado global y el fetch los eliges tú
- Porque no usa componentes
- Porque no tiene estado
pista: Angular trae router y más de fábrica; React no.
paso: Angular incluye router, formularios e inyección de serie.
paso: React es solo la capa de UI; tú eliges las demás piezas.
```

```practica
id: re0-vite
pregunta: ¿Con qué herramienta se crea y sirve un proyecto React moderno en este curso?
texto: Vite
pista: Reemplazó a create-react-app.
paso: Hace falta un servidor de desarrollo y empaquetador.
paso: Vite crea el proyecto y lo sirve en localhost:5173.
```
