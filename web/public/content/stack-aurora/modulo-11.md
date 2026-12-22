# Módulo 11: App móvil con Flutter

**Vienes de:** [Módulo 10: Frontend con React](/curso/stack-aurora/10).

Última pieza del stack: la app **móvil**. Con **Flutter** escribes una sola base de código en Dart y publicas para Android e iOS. Las ideas son las mismas que viste en React —UI, estado, consumo de API— con tres acentos propios de una app seria: la UI como **árbol de widgets**, una **arquitectura limpia** por capas, y **estado reactivo** con persistencia local para que la app funcione aun sin red.

**Necesitas:** el servicio de pedidos del [Módulo 4](/curso/stack-aurora/4) como backend. Flutter necesita su propio SDK (Dart), que no ejecutamos en este entorno; mostramos el código y la estructura, que es lo que llevas a tu máquina con Flutter instalado.

**Al terminar podrás:**
- Entender la UI de Flutter como un árbol de widgets.
- Organizar la app en capas (presentación, dominio, datos).
- Manejar estado reactivo con persistencia local para uso sin conexión.

## Aprende construyendo

### Tema 1: Widgets · Experto · 45 min

#### Explicación

En Flutter **todo es un widget**: un texto, un botón, el espaciado, la pantalla entera. Construyes la interfaz **componiendo** widgets dentro de otros, formando un árbol. Un widget recibe datos y describe cómo se ve; cuando los datos cambian, Flutter repinta solo lo necesario. Una `TarjetaPedido` en Dart se parece mucho al componente de React del módulo anterior:

```dart
class TarjetaPedido extends StatelessWidget {
  final Pedido pedido;
  const TarjetaPedido(this.pedido, {super.key});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        title: Text(pedido.id),
        subtitle: Text('Cliente: ${pedido.cliente} — \$${pedido.total}'),
      ),
    );
  }
}
```

#### Ejemplos

El árbol de widgets para una tarjeta de pedido:

```mermaid
flowchart TD
  C["Card"] --> L["ListTile"]
  L --> T["Text (id)"]
  L --> S["Text (cliente y total)"]
```

Flutter recorre ese árbol y lo dibuja píxel a píxel con su propio motor, idéntico en Android y iOS. Cuando `pedido` cambia, solo los `Text` afectados se repintan, no toda la pantalla. Igual que las props de React, los datos entran por el constructor del widget (`TarjetaPedido(pedido)`) y determinan lo que se ve.

#### Comprueba que funciona

En un dispositivo, esa `Card` aparece con el id del pedido como título y el cliente y total como subtítulo, con el aspecto nativo de Material Design. Cambiar el `Pedido` que recibe cambia lo que muestra, sin tocar la estructura del árbol: la misma reutilización que buscaste en React.

### Tema 2: Arquitectura limpia · Experto · 45 min

#### Explicación

Una app que crece se vuelve inmanejable si la pantalla habla directo con la red. La **arquitectura limpia** separa en capas con una regla de oro: las dependencias apuntan **hacia adentro**. La capa de **presentación** (widgets) usa la de **dominio** (casos de uso y entidades, sin saber de red ni de UI), y la de **datos** (repositorios que llaman a la API del Módulo 4) implementa lo que el dominio define. Así cambias la fuente de datos o la pantalla sin tocar la lógica de negocio.

```dart
// dominio: no sabe de Flutter ni de HTTP
abstract class RepositorioPedidos {
  Future<List<Pedido>> obtenerPedidos();
}
class VerPedidos {               // caso de uso
  final RepositorioPedidos repo;
  VerPedidos(this.repo);
  Future<List<Pedido>> call() => repo.obtenerPedidos();
}
```

#### Ejemplos

Las capas y el sentido de sus dependencias:

```mermaid
flowchart LR
  P["Presentación (widgets)"] --> D["Dominio (casos de uso)"]
  DA["Datos (API Módulo 4)"] --> D
```

El dominio queda en el centro y no depende de nadie: ni de Flutter ni de cómo llegan los datos. La presentación llama al caso de uso `VerPedidos`, y la capa de datos implementa `RepositorioPedidos` llamando al backend. El día que cambies de REST a otra fuente, solo tocas la capa de datos; la UI y el dominio ni se enteran.

#### Comprueba que funciona

Como el dominio no depende de la red, puedes probarlo con un repositorio falso (como hiciste en el Módulo 7) sin levantar el backend. Y como la presentación solo conoce el caso de uso, la pantalla no cambia aunque cambie la API: esa independencia es justo lo que hace mantenible una app grande.

### Tema 3: Estado reactivo y uso sin conexión · Experto · 40 min

#### Explicación

El estado en Flutter puede ser **reactivo**: un *store* (con MobX, por ejemplo) marca ciertos datos como observables, y los widgets que los usan se repintan solos cuando cambian. Para que la app sirva sin red, guardas los datos en una base **local** en el dispositivo (ObjectBox): al abrir, muestras lo guardado al instante y, si hay conexión, actualizas desde el backend. Es el mismo patrón de estado de React, llevado al móvil y con memoria local.

```dart
class StorePedidos = _StorePedidos with _$StorePedidos;
abstract class _StorePedidos with Store {
  @observable ObservableList<Pedido> pedidos = ObservableList();
  @action
  Future<void> cargar() async {
    pedidos = ObservableList.of(await verPedidos());  // caso de uso del Tema 2
  }
}
```

#### Ejemplos

Lo local se muestra primero; la red actualiza después:

```mermaid
flowchart LR
  A["Abrir app"] --> L["Lee base local (ObjectBox)"]
  L --> UI["Muestra al instante"]
  A --> R{"¿hay red?"}
  R -->|sí| API["Trae del backend y guarda"]
  API --> UI
```

El store expone `pedidos` como observable; cualquier widget que los lea se repinta cuando `cargar()` los actualiza, sin que tú llames a "repintar" a mano. Y como primero lee la base local, la app abre con contenido aun en el metro sin señal: la red, cuando vuelve, solo refresca.

#### Comprueba que funciona

Con datos en ObjectBox, la app arranca mostrando los últimos pedidos sin esperar a la red; al recuperar conexión, el `@action cargar()` actualiza el observable y los widgets se repintan solos. Ese es el cierre del stack: el mismo pedido nace en el backend (Módulo 1), se cobra (Módulo 6), se observa (Módulo 9) y se ve en la web (Módulo 10) y en el móvil, aquí.

## Qué sigue

Terminaste **Stack Aurora** de principio a fin: del primer endpoint al móvil, pasando por datos, seguridad, microservicios, eventos, pagos, pruebas, despliegue y observabilidad. El siguiente paso es tuyo: toma el proyecto final del curso y arma tu propio sistema juntando estas piezas.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sa11-widget
pregunta: En Flutter, la pieza básica de la interfaz es el...
texto: widget
pista: Todo es uno.
paso: Flutter no usa HTML.
paso: La UI se compone de widgets.
```

```practica
id: sa11-offline
pregunta: Para que la app móvil abra con contenido aun sin señal, usa una estrategia...
texto: offline-first
pista: Lee lo local primero, sincroniza después.
paso: Depender de la red deja la app inútil sin cobertura.
paso: Offline-first muestra lo guardado en local y sincroniza al reconectar.
```
