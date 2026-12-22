# Módulo 19: Gestión de estado corporativa con BLoC y Cubit (`flutter_bloc` y `bloc_test`)

> **Objetivo del módulo:** Dominar **`flutter_bloc 9.1.3`** y **`bloc_test 10.0.2`** en `aurora_app`, implementando `FiltroCatalogoCubit` y **`PedidoBloc`** con eventos trazables, estados inmutables con **`Equatable`** / `sealed class` y criterio arquitectónico frente a Riverpod 3.

**Vienes de:** [Módulo 18: Producción y publicación: entornos (`--dart-define-from-file`), Sentry, ofuscación y firma](/curso/flutter/18).

**Sigues con:** [Módulo 20: Seguridad móvil: OAuth 2.0 + PKCE, `flutter_secure_storage` y biometría (`local_auth`)](/curso/flutter/20).

---

### Tema 1: Cubit frente a BLoC: flujos unidireccionales y eventos trazables · Experto · 45 min

#### Explicación

En organizaciones con varios equipos trabajando sobre la misma app, muchas bases de código corporativas adoptan el patrón **BLoC** (*Business Logic Component*) para estandarizar cómo entran acciones desde la interfaz y cómo salen nuevos estados inmutables.

**`Cubit`** es la versión ligera: expones métodos directos (`seleccionarCategoria(...)`) que llaman `emit(nuevoEstado)`. **`Bloc`**, en cambio, recibe objetos de **evento** (`AgregarItemPedido`, `ConfirmarPedido`) pasando por un `Stream` trazable con `onTransition` y transformadores de concurrencia (`debounce`, `droppable`).

#### Ejemplos

```animacion
fl20-cubit-vs-bloc
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  UI["Widget UI"] -->|"bloc.add(ConfirmarPedido())"| Ev["Stream de Eventos"]
  Ev -->|"on<ConfirmarPedido>"| BL["PedidoBloc (Dominio)"]
  BL -->|"emit(PedidoConfirmado)"| St["Stream de Estados (Equatable)"]
  St -->|"BlocBuilder / BlocListener"| UI
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Cubit<String>` | Simplifica estado sin necesidad de crear clases de evento | Escribir eventos para un simple filtro añade ruido innecesario |
| `Bloc<Event, State>` | Audita cada transición `(evento, estadoActual -> siguienteEstado)` | Sin eventos explícitos cuesta rastrear qué disparó un cambio en flujos complejos |
| `emit(...)` inmutable | Emite un nuevo objeto distinto cuando cambia el estado | Mutar colecciones existentes hace que `BlocBuilder` ignore la actualización |

**`lib/features/pedidos/presentation/bloc/pedido_cubit.dart` en `aurora_app`:**

```dart
import 'package:flutter_bloc/flutter_bloc.dart';

// Cubit ideal para estado sencillo sin necesidad de clases de evento independientes
class FiltroCatalogoCubit extends Cubit<String> {
  FiltroCatalogoCubit() : super('todos');

  // Emite un nuevo filtro solo cuando cambia la selección del usuario
  void seleccionarCategoria(String categoria) => emit(categoria.trim().toLowerCase());
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app
flutter pub add flutter_bloc equatable dev:bloc_test
flutter analyze lib/features/pedidos/presentation/bloc/pedido_cubit.dart
```

```salida
Analyzing pedido_cubit.dart...
No issues found! (ran in 1.4s)
```

#### Comprueba que funciona

1. Añade `flutter_bloc`, `equatable` y `dev:bloc_test` a `aurora_app` y crea `pedido_cubit.dart`.
2. **Prueba en caliente · 2 min:** envuelve un filtro rápido con `BlocProvider(create: (_) => FiltroCatalogoCubit())` corriendo `flutter run -d chrome`, observa el cambio en vivo con **Flutter DevTools** y verifica que `emit('todos')` evita reconstrucciones duplicadas.
3. **Rompe y comprueba · 2 min:** pasa una cadena con espacios `'  Café '` en `seleccionarCategoria` quitando `.trim().toLowerCase()` y observa el fallo de coincidencia en `aurora_m20_bloc_test.dart`.

---

### Tema 2: Modelado de eventos y estados inmutables con `Equatable` y `sealed class` · Experto · 45 min

#### Explicación

Uno de los errores más costosos en pantallas transaccionales consiste en acumular banderas sueltas como `bool cargando`, `bool exito` y `String? error`, abriendo la puerta a estados imposibles (mostrar spinner y mensaje de error a la vez).

Combinar **`sealed class`** con **`Equatable`** elimina esa ambigüedad: cada momento del flujo (`PedidoBorrador`, `PedidoEnviando`, `PedidoConfirmado`, `PedidoError`) es una clase discreta e inmutable que compara sus `props` por valor.

#### Ejemplos

```animacion
fl20-bloc-eventos-estados
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `sealed class PedidoState` | Garantiza que el compilador exija manejar todos los estados posibles | Al agregar un nuevo estado quedarían pantallas olvidadas sin aviso |
| `Equatable` + `List<Object?> get props` | Compara estado nuevo vs anterior por contenido real | `flutter_bloc` cree que dos instancias iguales son distintas y repinta sin necesidad |
| Copia con spread `{...actuales, sku: n}` | Preserva inmutabilidad evitando alterar el mapa del estado previo | Modificar `actuales[sku] = n` corrompe comparaciones de igualdad en `blocTest` |

**Implementación en `lib/features/pedidos/presentation/bloc/pedido_bloc.dart`:**

```dart
import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

// Contrato de repositorio inyectable para pruebas aisladas con mocktail
abstract class PedidoRepositorio {
  Future<String> enviarPedido(Map<String, int> itemsPorSku);
}

// Eventos inmutables trazables en BLoC
sealed class PedidoEvent extends Equatable {
  const PedidoEvent();
  @override
  List<Object?> get props => [];
}

class AgregarItemPedido extends PedidoEvent {
  final String sku;
  const AgregarItemPedido(this.sku);
  @override
  List<Object?> get props => [sku];
}

class ConfirmarPedido extends PedidoEvent {
  const ConfirmarPedido();
}

// Estados discretos e inmutables para evitar banderas booleanas contradictorias
sealed class PedidoState extends Equatable {
  const PedidoState();
  @override
  List<Object?> get props => [];
}

class PedidoBorrador extends PedidoState {
  final Map<String, int> items;
  const PedidoBorrador([this.items = const {}]);
  @override
  List<Object?> get props => [items];
}

class PedidoEnviando extends PedidoState {
  final Map<String, int> items;
  const PedidoEnviando(this.items);
  @override
  List<Object?> get props => [items];
}

class PedidoConfirmado extends PedidoState {
  final String codigoOrden;
  const PedidoConfirmado(this.codigoOrden);
  @override
  List<Object?> get props => [codigoOrden];
}

class PedidoError extends PedidoState {
  final String mensaje;
  const PedidoError(this.mensaje);
  @override
  List<Object?> get props => [mensaje];
}

class PedidoBloc extends Bloc<PedidoEvent, PedidoState> {
  final PedidoRepositorio _repositorio;

  PedidoBloc(this._repositorio) : super(const PedidoBorrador()) {
    on<AgregarItemPedido>(_alAgregarItem);
    on<ConfirmarPedido>(_alConfirmarPedido);
  }

  void _alAgregarItem(AgregarItemPedido event, Emitter<PedidoState> emit) {
    final actuales = switch (state) {
      PedidoBorrador(:final items) => items,
      _ => const <String, int>{},
    };
    emit(PedidoBorrador({...actuales, event.sku: (actuales[event.sku] ?? 0) + 1}));
  }

  Future<void> _alConfirmarPedido(ConfirmarPedido event, Emitter<PedidoState> emit) async {
    final actuales = switch (state) {
      PedidoBorrador(:final items) => items,
      _ => const <String, int>{},
    };
    if (actuales.isEmpty) {
      emit(const PedidoError('No puedes confirmar un pedido vacío'));
      return;
    }
    emit(PedidoEnviando(actuales));
    try {
      final codigo = await _repositorio.enviarPedido(actuales);
      emit(PedidoConfirmado(codigo));
    } catch (e) {
      emit(PedidoError('Error al confirmar pedido: $e'));
    }
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze lib/features/pedidos/presentation/bloc/pedido_bloc.dart
```

```salida
Analyzing pedido_bloc.dart...
No issues found! (ran in 1.3s)
```

#### Comprueba que funciona

1. Implementa `pedido_bloc.dart` verificando que ningún estado comparte banderas ambiguas y todo campo es `final`.
2. **Rompe y comprueba · 2 min:** quita `items` de `List<Object?> get props` en `PedidoBorrador` y observa cómo `PedidoBloc` deja de emitir actualizaciones cuando agregas un segundo artículo porque `Equatable` considera ambos borradores idénticos.

---

### Tema 3: Pruebas deterministas de BLoC con `bloc_test` y `mocktail` · Experto · 45 min

#### Explicación

Probar flujos asíncronos manualmente con `StreamController` o `Future.delayed` produce pruebas lentas e intermitentes. El paquete **`bloc_test`** coordina el ciclo de vida del `Bloc` (`build`), despacha eventos (`act`), espera el drenado del stream y compara la secuencia exacta (`expect`) contra instancias `Equatable`.

Además, su bloque **`verify`** comprueba mediante `mocktail` que no se enviaron peticiones duplicadas al repositorio ni se llamó a la red cuando el carrito estaba vacío.

#### Ejemplos

```animacion
fl20-bloc-test
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `blocTest<PedidoBloc, PedidoState>` | Crea, actúa, recolecta stream de estados y cierra el BLoC automáticamente | Fugas de suscripciones o condiciones de carrera por `Future.delayed` |
| `expect: () => const [...]` | Valida no solo el estado final sino también estados intermedios (`PedidoEnviando`) | Olvidar verificar el spinner `PedidoEnviando` dejaría regresiones visuales |
| `verifyNever(() => repo.enviarPedido(any()))` | Certifica que validaciones de borrador frenan antes de tocar la red | Un pedido vacío dispararía POST inútiles al servidor |

**`test/aurora_m20_bloc_test.dart` completo y verificado:**

```dart
import 'package:aurora_app/features/pedidos/presentation/bloc/pedido_bloc.dart';
import 'package:aurora_app/features/pedidos/presentation/bloc/pedido_cubit.dart';
import 'package:bloc_test/bloc_test.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockPedidoRepositorio extends Mock implements PedidoRepositorio {}

void main() {
  group('M20: BLoC y Cubit con bloc_test', () {
    late MockPedidoRepositorio repo;

    setUp(() {
      // Doble aislado por prueba para evitar llamadas reales a red
      repo = MockPedidoRepositorio();
    });

    blocTest<FiltroCatalogoCubit, String>(
      'FiltroCatalogoCubit normaliza categoría seleccionada',
      build: () => FiltroCatalogoCubit(),
      act: (cubit) => cubit.seleccionarCategoria('  Café '),
      expect: () => ['café'],
    );

    blocTest<PedidoBloc, PedidoState>(
      'PedidoBloc emite PedidoEnviando y PedidoConfirmado al confirmar items válidos',
      build: () {
        when(() => repo.enviarPedido({'CAF-001': 1})).thenAnswer((_) async => 'ORD-2026-01');
        return PedidoBloc(repo);
      },
      act: (bloc) => bloc
        ..add(const AgregarItemPedido('CAF-001'))
        ..add(const ConfirmarPedido()),
      expect: () => const [
        PedidoBorrador({'CAF-001': 1}),
        PedidoEnviando({'CAF-001': 1}),
        PedidoConfirmado('ORD-2026-01'),
      ],
      verify: (_) {
        verify(() => repo.enviarPedido({'CAF-001': 1})).called(1);
      },
    );

    blocTest<PedidoBloc, PedidoState>(
      'PedidoBloc rechaza confirmar pedido vacío sin llamar al repositorio',
      build: () => PedidoBloc(repo),
      act: (bloc) => bloc.add(const ConfirmarPedido()),
      expect: () => const [
        PedidoError('No puedes confirmar un pedido vacío'),
      ],
      verify: (_) {
        verifyNever(() => repo.enviarPedido(any()));
      },
    );
  });
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m20_bloc_test.dart --reporter expanded
```

```salida
00:00 +0: M20: BLoC y Cubit con bloc_test FiltroCatalogoCubit normaliza categoría seleccionada
00:00 +1: M20: BLoC y Cubit con bloc_test PedidoBloc emite PedidoEnviando y PedidoConfirmado al confirmar items válidos
00:00 +2: M20: BLoC y Cubit con bloc_test PedidoBloc rechaza confirmar pedido vacío sin llamar al repositorio
00:00 +3: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m20_bloc_test.dart --reporter expanded` y confirma `00:00 +3: All tests passed!`.
2. **Rompe y comprueba · 2 min:** quita `emit(PedidoEnviando(actuales));` de `_alConfirmarPedido` y observa cómo `blocTest` señala exactamente la falta del estado intermedio en la lista esperada.

---

### Tema 4: Criterio arquitectónico: cuándo elegir Riverpod 3 vs BLoC en equipos grandes · Experto · 45 min

#### Explicación

En entrevistas y proyectos empresariales no basta saber usar una librería: debes saber justificar por qué elegirías **Riverpod 3** o **BLoC**. Ambos separan la lógica de los widgets y permiten inyección limpia para testing.

Usa **Riverpod** cuando primas composición reactiva concisa entre proveedores y caché asíncrona (`AsyncNotifier`, `select`). Usa **BLoC** cuando la empresa exige trazabilidad estricta evento → estado en flujos complejos, múltiples desarrolladores tocando la misma pantalla y transformadores de concurrencia (`bloc_concurrency`).

#### Ejemplos

```animacion
fl20-riverpod-vs-bloc
```

**Entiende cada pieza antes de programar:**

| Criterio | Riverpod 3 (`Notifier` / `AsyncNotifier`) | BLoC / Cubit (`flutter_bloc`) |
|---|---|---|
| Curva y *boilerplate* | Muy conciso; sin clases separadas por evento | Más explícito: separa `Event`, `State` y `Bloc` |
| Dependencia del árbol UI | Funciona fuera de `BuildContext` con `Ref` | Usa `BlocProvider` del árbol o se inyecta con `get_it` |
| Concurrencia y auditoría | Manual o mediante proveedores derivados | Nativos (`onTransition`, `droppable`, `restartable`) |
| Suite de pruebas | `ProviderContainer` + `overrides` + `addTearDown` | `blocTest` verificando secuencia completa de emisiones |

```dart
// Guía rápida dentro de aurora_app: cada herramienta en el dominio donde más brilla
const matrizDecisionEstado = <String, String>{
  'catalogo_y_filtros': 'Riverpod AsyncNotifier + select() para lectura reactiva concisa',
  'checkout_transaccional': 'PedidoBloc + Equatable + bloc_test para máquina de estados auditable',
  'regla_oro': 'Nunca mezcles ambos gestores manejando la misma entidad en el mismo widget',
};
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze && flutter test test/aurora_m5_riverpod_test.dart test/aurora_m20_bloc_test.dart
```

```salida
Analyzing aurora_app...
No issues found! (ran in 1.7s)
00:00 +6: All tests passed!
```

#### Comprueba que funciona

1. Corre ambas suites juntas (`aurora_m5_riverpod_test.dart` y `aurora_m20_bloc_test.dart`) confirmando convivencia limpia dentro de `aurora_app`.
2. **Prueba en caliente · 2 min:** arranca `flutter run -d chrome` y documenta en el README del equipo qué pantallas usan `ProviderScope` (catálogo) y cuáles adoptan `BlocBuilder` (checkout), evitando duplicar la misma fuente de verdad.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl19-bloc
pregunta: En el patrón BLoC, la UI envía ... y recibe ...
opciones:
- SQL y filas
- [x] Eventos (lo que pasó) y recibe Estados (cómo queda la UI)
- HTML y CSS
- Nada
pista: Eventos entran, estados salen.
paso: La UI no muta el estado directo.
paso: Envía eventos al BLoC y este emite estados que la UI pinta.
```

```practica
id: fl19-cubit
pregunta: Un Cubit frente a un BLoC es...
opciones:
- Más complejo
- [x] Una versión simplificada: expone métodos que emiten estados, sin eventos explícitos
- Para animaciones
- Una base de datos
pista: Menos ceremonia que BLoC.
paso: BLoC usa eventos explícitos, útil en flujos complejos.
paso: Cubit simplifica: llamas un método y emite el nuevo estado.
```
