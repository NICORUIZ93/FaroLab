# Módulo 8: Datos del servidor con React Query

**Vienes de:** [Módulo 7: Context API y hooks propios](/curso/react/7).

**Sigues con:** [Módulo 9: Rendimiento, testing y proyecto](/curso/react/9).

En el módulo 4 trajiste datos con `useEffect` a mano: manejar carga, error, caché y recarga así se vuelve repetitivo y propenso a errores. **React Query** (TanStack Query) hace todo eso por ti: cachea, deduplica peticiones, revalida y expone estados limpios. Es la forma profesional de manejar datos del servidor en React.

**Necesitas:** el consumo de API con `useEffect` del [Módulo 4](/curso/react/4).

**Al terminar podrás:**
- Entender qué problemas resuelve React Query frente a useEffect.
- Leer los estados de una consulta (cargando, error, datos).
- Renderizar la lista con los datos ya cacheados.

## Aprende construyendo

### Tema 1: useQuery y sus estados · Experto · 45 min

#### Explicación

`useQuery({ queryKey, queryFn })` recibe una **clave** (para cachear) y una **función** que trae los datos, y devuelve un objeto con `isLoading`, `isError` y `data`. React Query cachea por `queryKey`: si dos componentes piden lo mismo, hace **una** petición y comparte el resultado. Y revalida en segundo plano cuando conviene, sin que tú escribas esa lógica.

#### Ejemplos

```mermaid
flowchart LR
  Q["useQuery(['pedidos'], fetchPedidos)"] --> S{"estado"}
  S -->|isLoading| L["spinner"]
  S -->|isError| E["error"]
  S -->|data| D["lista"]
```

```tsx
const { isLoading, isError, data } = useQuery({
  queryKey: ['pedidos'],
  queryFn: () => fetch('/pedidos').then(r => r.json()),
});
if (isLoading) return <p>Cargando...</p>;
if (isError)   return <p>Error</p>;
return <ul>{data.map(p => <li key={p.id}>{p.cliente}</li>)}</ul>;
```

```salida
estado inicial: isLoading: muestra spinner
tras cargar:    data: [{"id":"P-1","cliente":"Ana"}]
render:         <ul><li>Ana</li><li>Luis</li></ul>
```

![Captura real (tema 1): los estados de useQuery — «isLoading» muestra un spinner y «data» muestra la lista (Ana, Luis).](./figures/m08-tema1.png)

React Query pasa de cargando a datos sin que escribas useState + useEffect ni las banderas a mano.


#### Comprueba que funciona

La consulta pasó de `isLoading` (spinner) a `data` (la lista) sin que escribieras el `useState` + `useEffect` + tres banderas a mano. React Query manejó la carga, el error y el resultado. Y como cachea por `['pedidos']`, si otra pantalla pide lo mismo no vuelve a golpear el servidor: reusa la caché.

### Tema 2: Caché, revalidación y mutaciones · Experto · 40 min

#### Explicación

La caché de React Query marca los datos como "frescos" o "viejos" (*stale*). Cuando están viejos, los revalida en segundo plano (por ejemplo, al volver a la pestaña) y actualiza la UI sola. Para **cambiar** datos usas `useMutation`, y tras una mutación exitosa **invalidas** la query (`invalidateQueries`) para que se recargue con lo nuevo. Así la pantalla siempre refleja el servidor sin recargas manuales.

#### Ejemplos

```mermaid
flowchart LR
  M["useMutation(crearPedido)"] --> OK["éxito"]
  OK --> INV["invalidateQueries(['pedidos'])"]
  INV --> RE["la lista se recarga sola"]
```

```tsx
const mut = useMutation({
  mutationFn: (nuevo) => fetch('/pedidos', { method: 'POST', body: JSON.stringify(nuevo) }),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['pedidos'] }),
});
```

```salida
crear pedido -> onSuccess invalida ['pedidos'] -> la lista se recarga con el nuevo pedido
```

#### Comprueba que funciona

Tras crear un pedido, `onSuccess` invalida la query `['pedidos']`: React Query la marca vieja y la recarga, así la lista muestra el nuevo pedido sin que recargues la página ni toques el estado a mano. Esa coordinación caché-servidor es justo lo que con `useEffect` tendrías que programar y mantener tú.

## Qué sigue

En el **Módulo 9** cierras el curso: optimización de re-renders, testing y el proyecto final que junta componentes, estado, efectos, Context, React Query, Redux y rutas.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: re8-usequery
pregunta: useQuery devuelve, además de data, dos banderas clave de estado. ¿Cuáles?
opciones:
- isBig e isSmall
- [x] isLoading e isError
- isOpen e isClosed
- isRed e isBlue
pista: Carga y fallo.
paso: La consulta puede estar cargando o haber fallado.
paso: isLoading e isError cubren esos casos; data trae el resultado.
```

```practica
id: re8-invalidate
pregunta: Tras crear un pedido con useMutation, ¿cómo logras que la lista se recargue con lo nuevo?
texto: invalidateQueries
pista: Marca la query como vieja para que se recargue.
paso: La caché tiene la lista anterior.
paso: invalidateQueries(['pedidos']) la invalida y React Query la recarga.
```
