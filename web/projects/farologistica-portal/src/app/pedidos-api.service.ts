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
