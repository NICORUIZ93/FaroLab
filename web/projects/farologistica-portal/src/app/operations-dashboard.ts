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
