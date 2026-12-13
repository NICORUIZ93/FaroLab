import 'dart:async';
import 'dart:io';

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';
import 'package:uuid/uuid.dart';

import '../models/pedido.dart';
import '../services/auth_service.dart';
import '../services/offline_store.dart';
import '../services/pedidos_api_service.dart';

class OperationsScreen extends StatefulWidget {
  const OperationsScreen({
    required this.auth,
    required this.api,
    required this.offlineStore,
    required this.onSignOut,
    super.key,
  });

  final AuthRepository auth;
  final PedidosRepository api;
  final OfflineStore offlineStore;
  final Future<void> Function() onSignOut;

  @override
  State<OperationsScreen> createState() => _OperationsScreenState();
}

class _OperationsScreenState extends State<OperationsScreen> {
  static const _uuid = Uuid();

  final _connectivity = Connectivity();
  final _imagePicker = ImagePicker();
  StreamSubscription<List<ConnectivityResult>>? _connectivitySubscription;
  String? _ownerId;
  List<Pedido> _orders = [];
  List<PendingOperation> _pending = [];
  bool _loading = true;
  bool _busy = false;
  bool _syncing = false;
  bool _online = false;
  String? _error;
  String? _offlineMessage;

  @override
  void initState() {
    super.initState();
    _initialize();
    _connectivitySubscription = _connectivity.onConnectivityChanged.listen((
      results,
    ) {
      final online = results.any((result) => result != ConnectivityResult.none);
      if (mounted) setState(() => _online = online);
      if (online) unawaited(_synchronize());
    });
  }

  @override
  void dispose() {
    _connectivitySubscription?.cancel();
    super.dispose();
  }

  Future<void> _initialize() async {
    try {
      _ownerId = await widget.auth.subject();
      await _loadOrders();
      final results = await _connectivity.checkConnectivity();
      if (mounted) {
        setState(
          () => _online = results.any(
            (result) => result != ConnectivityResult.none,
          ),
        );
      }
    } on Exception catch (error) {
      if (mounted) setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _loadOrders() async {
    final ownerId = _ownerId;
    if (ownerId == null) return;
    try {
      final orders = await widget.api.listar();
      await widget.offlineStore.cacheOrders(ownerId, orders);
      _orders = orders;
      _offlineMessage = null;
    } on Exception catch (error) {
      _orders = await widget.offlineStore.cachedOrders(ownerId);
      _offlineMessage = _orders.isEmpty
          ? 'No se pudieron cargar los pedidos: $error'
          : 'Sin conexión. Mostrando pedidos guardados en este dispositivo.';
    }
    _pending = await widget.offlineStore.pendingOperations(ownerId);
    if (mounted) setState(() {});
  }

  Future<void> _queueTransition(Pedido pedido, EstadoPedido estado) async {
    final ownerId = _ownerId;
    if (ownerId == null) return;
    setState(() => _busy = true);
    try {
      await widget.offlineStore.enqueueTransition(
        ownerId: ownerId,
        pedidoId: pedido.id,
        estado: estado,
        idempotencyKey: _uuid.v4(),
      );
      await _loadOrders();
      await _synchronize();
    } on Exception catch (error) {
      _showMessage('No se pudo guardar el cambio: $error');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _captureEvidence(Pedido pedido) async {
    final ownerId = _ownerId;
    if (ownerId == null) return;
    try {
      final image = await _imagePicker.pickImage(
        source: ImageSource.camera,
        imageQuality: 80,
        maxWidth: 1600,
      );
      if (image == null) return;
      setState(() => _busy = true);
      await widget.offlineStore.enqueueEvidence(
        ownerId: ownerId,
        pedidoId: pedido.id,
        source: File(image.path),
        idempotencyKey: _uuid.v4(),
      );
      await _loadOrders();
      await _synchronize();
    } on Exception catch (error) {
      _showMessage('No se pudo guardar la evidencia: $error');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _synchronize() async {
    final ownerId = _ownerId;
    if (ownerId == null || _syncing) return;
    setState(() => _syncing = true);
    var completed = 0;
    String? failure;
    try {
      final connectivity = await _connectivity.checkConnectivity();
      if (connectivity.every((result) => result == ConnectivityResult.none)) {
        _offlineMessage =
            'Sin conexión. Los cambios quedan guardados para sincronizar.';
        return;
      }

      final pending = await widget.offlineStore.pendingOperations(ownerId);
      for (final operation in pending) {
        try {
          switch (operation.kind) {
            case PendingOperationKind.transition:
              await widget.api.cambiarEstado(
                pedidoId: operation.pedidoId,
                estado: operation.estado!,
                idempotencyKey: operation.idempotencyKey,
              );
            case PendingOperationKind.evidence:
              await widget.api.cargarEvidencia(
                pedidoId: operation.pedidoId,
                bytes: await widget.offlineStore.evidenceBytes(operation),
                nombreArchivo: operation.fileName!,
                idempotencyKey: operation.idempotencyKey,
              );
          }
          await widget.offlineStore.remove(operation);
          completed++;
        } on HttpException catch (error) {
          failure = error.message;
          if (RegExp(r'^HTTP 4\d\d\b').hasMatch(error.message)) {
            continue;
          }
          break;
        } on Exception catch (error) {
          failure = error.toString();
          break;
        }
      }
      await _loadOrders();
      _offlineMessage =
          failure ??
          (pending.isEmpty
              ? null
              : '$completed operación(es) sincronizada(s).');
    } on Exception catch (error) {
      failure = error.toString();
      _offlineMessage = 'No se pudo sincronizar: $failure';
    } finally {
      if (mounted) {
        setState(() => _syncing = false);
        if (failure != null) _showMessage('Sincronización pausada: $failure');
        if (completed > 0 && failure == null) {
          _showMessage('$completed operación(es) sincronizada(s).');
        }
      }
    }
  }

  EstadoPedido _displayedState(Pedido pedido) {
    for (final operation in _pending) {
      if (operation.pedidoId == pedido.id &&
          operation.kind == PendingOperationKind.transition) {
        return operation.estado!;
      }
    }
    return pedido.estado;
  }

  int _pendingEvidenceCount(int pedidoId) => _pending
      .where(
        (operation) =>
            operation.pedidoId == pedidoId &&
            operation.kind == PendingOperationKind.evidence,
      )
      .length;

  bool _hasPendingTransition(int pedidoId) => _pending.any(
    (operation) =>
        operation.pedidoId == pedidoId &&
        operation.kind == PendingOperationKind.transition,
  );

  void _showMessage(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  Color _stateColor(EstadoPedido estado, ColorScheme colors) =>
      switch (estado) {
        EstadoPedido.entregado => colors.primary,
        EstadoPedido.incidencia => colors.error,
        EstadoPedido.enRuta => colors.tertiary,
        EstadoPedido.asignado => colors.secondary,
        EstadoPedido.creado => colors.outline,
      };

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Mis entregas'),
        actions: [
          IconButton(
            onPressed: _syncing || _busy ? null : _synchronize,
            tooltip: 'Sincronizar cambios pendientes',
            icon: _syncing
                ? const SizedBox.square(
                    dimension: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : Badge(
                    isLabelVisible: _pending.isNotEmpty,
                    label: Text('${_pending.length}'),
                    child: const Icon(Icons.sync),
                  ),
          ),
          IconButton(
            onPressed: _busy ? null : widget.onSignOut,
            tooltip: 'Cerrar sesión',
            icon: const Icon(Icons.logout),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _loadOrders,
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                children: [
                  _connectionBanner(colors),
                  if (_offlineMessage != null) ...[
                    const SizedBox(height: 12),
                    _messageBanner(_offlineMessage!, colors),
                  ],
                  if (_error != null) ...[
                    const SizedBox(height: 12),
                    _messageBanner(_error!, colors, isError: true),
                  ],
                  const SizedBox(height: 12),
                  if (_orders.isEmpty)
                    _emptyState(colors)
                  else
                    ..._orders.map((pedido) => _pedidoCard(pedido, colors)),
                ],
              ),
            ),
    );
  }

  Widget _connectionBanner(ColorScheme colors) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
    decoration: BoxDecoration(
      color: _online ? colors.primaryContainer : colors.surfaceContainerHigh,
      borderRadius: BorderRadius.circular(14),
    ),
    child: Row(
      children: [
        Icon(
          _online ? Icons.wifi : Icons.wifi_off,
          color: _online ? colors.onPrimaryContainer : colors.onSurfaceVariant,
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            _online
                ? 'Conectado · los cambios se sincronizan automáticamente'
                : 'Sin conexión · puedes registrar cambios y evidencias',
            style: TextStyle(
              color: _online
                  ? colors.onPrimaryContainer
                  : colors.onSurfaceVariant,
            ),
          ),
        ),
      ],
    ),
  );

  Widget _messageBanner(
    String message,
    ColorScheme colors, {
    bool isError = false,
  }) => Container(
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(
      color: isError ? colors.errorContainer : colors.secondaryContainer,
      borderRadius: BorderRadius.circular(14),
    ),
    child: Text(
      message,
      style: TextStyle(
        color: isError ? colors.onErrorContainer : colors.onSecondaryContainer,
      ),
    ),
  );

  Widget _emptyState(ColorScheme colors) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 56, horizontal: 18),
    child: Column(
      children: [
        Icon(Icons.inventory_2_outlined, size: 48, color: colors.outline),
        const SizedBox(height: 12),
        Text(
          'No hay pedidos asignados',
          style: Theme.of(context).textTheme.titleLarge,
        ),
        const SizedBox(height: 6),
        Text(
          'Cuando te asignen una entrega, aparecerá aquí.',
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.bodyMedium,
        ),
      ],
    ),
  );

  Widget _pedidoCard(Pedido pedido, ColorScheme colors) {
    final state = _displayedState(pedido);
    final hasPendingTransition = _hasPendingTransition(pedido.id);
    final evidenceCount = _pendingEvidenceCount(pedido.id);
    final stateColor = _stateColor(state, colors);

    return Card(
      margin: const EdgeInsets.symmetric(vertical: 8),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Text(
                    'Pedido #${pedido.id}',
                    style: Theme.of(context).textTheme.titleLarge
                        ?.copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
                DecoratedBox(
                  decoration: BoxDecoration(
                    color: stateColor.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(30),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 11,
                      vertical: 7,
                    ),
                    child: Text(
                      state.label,
                      style: TextStyle(
                        color: stateColor,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              pedido.cliente,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 4),
            Text(pedido.direccion),
            const SizedBox(height: 8),
            Text(
              '${pedido.valor} COP${pedido.conductor == null ? '' : ' · ${pedido.conductor}'}',
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if (hasPendingTransition || evidenceCount > 0) ...[
              const SizedBox(height: 8),
              Text(
                [
                  if (hasPendingTransition)
                    'Cambio pendiente de sincronización',
                  if (evidenceCount > 0)
                    '$evidenceCount evidencia(s) pendiente(s)',
                ].join(' · '),
                style: TextStyle(color: colors.tertiary),
              ),
            ],
            const SizedBox(height: 14),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                if (state == EstadoPedido.enRuta)
                  OutlinedButton.icon(
                    onPressed: _busy ? null : () => _captureEvidence(pedido),
                    icon: const Icon(Icons.add_a_photo_outlined),
                    label: const Text('Tomar evidencia'),
                  ),
                if (state.siguientes.isNotEmpty)
                  PopupMenuButton<EstadoPedido>(
                    enabled: !_busy && !hasPendingTransition,
                    onSelected: (next) => _queueTransition(pedido, next),
                    itemBuilder: (context) => state.siguientes
                        .map(
                          (next) => PopupMenuItem(
                            value: next,
                            child: Text('Marcar: ${next.label}'),
                          ),
                        )
                        .toList(),
                    child: Container(
                      decoration: BoxDecoration(
                        color: colors.secondaryContainer,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 10,
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.swap_horiz),
                          const SizedBox(width: 8),
                          Text(
                            hasPendingTransition
                                ? 'Cambio pendiente'
                                : 'Actualizar estado',
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
