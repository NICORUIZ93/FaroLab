# Módulo 7: Context API y hooks propios

**Vienes de:** [Módulo 6: Enrutamiento y formularios](/curso/react/6).

**Sigues con:** [Módulo 8: Datos del servidor con React Query](/curso/react/8).

Pasar un dato por props de padre a hijo a nieto a bisnieto ("prop drilling") es tedioso. La **Context API** deja que un valor (el tema, el usuario) baje a cualquier profundidad sin pasarlo nivel a nivel. Y los **hooks propios** te dejan empaquetar lógica con estado para reutilizarla entre componentes.

**Necesitas:** estado y componentes de los módulos anteriores.

**Al terminar podrás:**
- Compartir un valor con Context sin prop drilling.
- Consumir el contexto con `useContext`.
- Extraer lógica reutilizable en un hook propio.

## Aprende construyendo

### Tema 1: Context API · Experto · 40 min

#### Explicación

Creas un contexto con `createContext`, envuelves una parte del árbol en su `Provider` con un `value`, y cualquier componente de adentro lee ese valor con `useContext`, sin importar cuán profundo esté. Es ideal para datos "globales de una zona": el tema visual, el idioma, el usuario autenticado. Para estado que cambia mucho y lo comparte toda la app, sigues prefiriendo Redux (módulo 5).

#### Ejemplos

```mermaid
flowchart TD
  P["Provider value='oscuro'"] --> B["Barra"]
  B --> BT["Boton (useContext)"]
  BT --> R["lee 'oscuro' sin props"]
```

```tsx
const TemaCtx = createContext('claro');
function Boton() {
  const tema = useContext(TemaCtx);
  return <button className={tema}>tema: {tema}</button>;
}
// <TemaCtx.Provider value="oscuro"><Barra /></TemaCtx.Provider>
```

```salida
<div><button class="oscuro">tema: oscuro</button></div>
```

![Captura real (ejemplo del tema 1): el mismo componente Boton renderizado bajo dos Provider distintos — con value="claro" el botón sale claro y dice «tema: claro»; con value="oscuro" sale oscuro y dice «tema: oscuro».](./figures/m07-tema1-context.png)

El mismo botón, sin cambiarle una línea, se ve distinto según el `value` del Provider que tenga encima: eso es leer el tema desde el contexto.

#### Comprueba que funciona

El botón, anidado dentro de `Barra` dentro del `Provider`, leyó `"oscuro"` sin que nadie le pasara props: lo tomó del contexto. Cambiar el `value` del Provider repinta a todos los que lo consumen. Eso elimina el prop drilling para datos de una zona.

### Tema 2: Hooks propios · Experto · 40 min

#### Explicación

Un **hook propio** es una función cuyo nombre empieza por `use` y que usa otros hooks dentro. Sirve para extraer lógica con estado y reutilizarla: un `useToggle` para abrir/cerrar, un `useLocalStorage` para persistir. El componente queda limpio y la lógica, probada en un solo sitio. Siguen las mismas reglas de los hooks: se llaman siempre en el nivel superior, nunca dentro de condicionales.

#### Ejemplos

```mermaid
flowchart LR
  H["useToggle(false)"] --> E["[valor, alternar]"]
  E --> C1["Componente A lo usa"]
  E --> C2["Componente B lo usa"]
```

```tsx
function useToggle(inicial) {
  const [valor, setValor] = useState(inicial);
  const alternar = () => setValor(v => !v);
  return [valor, alternar];
}
// uso: const [abierto, alternar] = useToggle(false);
```

```salida
useToggle: false -> 3 toggles -> true
```

![Captura real (tema 2): el hook propio useToggle — estado inicial «cerrado» (false) y tras alternar «abierto» (true).](./figures/m07-tema2.png)

La lógica de alternar vive en un solo hook reutilizable que cualquier componente puede usar.


#### Comprueba que funciona

Partiendo de `false`, tres llamadas a `alternar` dejaron el valor en `true`. Esa lógica de alternado vive en un solo hook reutilizable: cualquier componente que necesite abrir/cerrar lo usa sin repetir el `useState` ni el `setValor(v => !v)`. Así se comparte comportamiento, no solo datos.

## Qué sigue

En el **Módulo 8** traes datos del servidor como un profesional con **React Query**: caché, estados de carga/error y revalidación automática, sin manejar todo a mano con useEffect.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: re7-context
pregunta: ¿Qué problema resuelve la Context API?
opciones:
- Hace la app más rápida
- [x] Evita el prop drilling: un valor baja a cualquier profundidad sin pasarlo nivel a nivel
- Reemplaza al servidor
- Anima componentes
pista: Pasar props por muchos niveles es tedioso.
paso: Sin Context, el dato se pasa de padre a hijo a nieto por props.
paso: El Provider lo publica y cualquier descendiente lo lee con useContext.
```

```practica
id: re7-hook
pregunta: El nombre de un hook propio debe empezar por...
texto: use
pista: Como useState, useEffect, useToggle.
paso: React identifica los hooks por la convención de nombre.
paso: Un hook propio empieza por "use" (useToggle, useLocalStorage).
```
