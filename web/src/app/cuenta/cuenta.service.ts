import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { ProgressService } from '../progress.service';
import { CopiaProgreso, fusionarProgreso, mismoProgreso } from './fusion-progreso';

/** Único permiso que se pide: la carpeta privada de esta aplicación en el Drive de la persona. No ve sus archivos. */
const PERMISO = 'https://www.googleapis.com/auth/drive.appdata';
const LIBRERIA = 'https://accounts.google.com/gsi/client';
const DRIVE = 'https://www.googleapis.com/drive/v3';
const SUBIDA = 'https://www.googleapis.com/upload/drive/v3/files';
const ARCHIVO = 'farolab-progreso.json';
const CUENTA_KEY = 'farolab-cuenta-v1';
/** Quién usó este navegador por última vez, aunque haya salido: evita mezclar el avance de dos personas. */
const ULTIMA_KEY = 'farolab-cuenta-ultima';
const APARTADO_KEY = 'farolab-cuenta-apartado-';
const ESPERA_MS = 3000;

export type EstadoCuenta = 'fuera' | 'entrando' | 'guardando' | 'guardado' | 'pendiente' | 'vencida' | 'sin-conexion' | 'error';

interface CuentaGuardada { id: string; correo: string; base: CopiaProgreso | null; }
interface Ficha { access_token?: string; expires_in?: number | string; error?: string; scope?: string; }
interface ClienteFicha { requestAccessToken(o?: { prompt?: string; login_hint?: string }): void; }
interface GoogleCuentas {
  accounts: { oauth2: {
    initTokenClient(c: { client_id: string; scope: string; callback: (f: Ficha) => void; error_callback: (e: { type: string }) => void }): ClienteFicha;
    revoke(ficha: string, listo?: () => void): void;
  } };
}

class FichaVencida extends Error {}

/**
 * Entrar con Google y guardar el avance en la nube, sin servidor propio: el archivo vive en el Drive de cada
 * persona, en una carpeta que solo esta página puede abrir. La ficha de acceso queda en memoria y dura cerca de una hora.
 */
@Injectable({ providedIn: 'root' })
export class CuentaService {
  private readonly doc = inject(DOCUMENT);
  private readonly progreso = inject(ProgressService);
  private readonly clienteId = this.doc.querySelector<HTMLMetaElement>('meta[name="google-client-id"]')?.content.trim() ?? '';

  readonly disponible = this.clienteId !== '' && (this.doc.defaultView?.isSecureContext ?? false);
  readonly estado = signal<EstadoCuenta>('fuera');
  readonly mensaje = signal('');
  private readonly cuenta = signal<CuentaGuardada | null>(this.leer(CUENTA_KEY));
  readonly correo = computed(() => this.cuenta()?.correo ?? '');

  private ficha: { valor: string; vence: number } | null = null;
  private temporizador: ReturnType<typeof setTimeout> | undefined;
  private enCurso: Promise<void> | null = null;
  private otraVez = false;

  constructor() {
    if (!this.disponible) return;
    if (this.cuenta()) this.estado.set('vencida');
    effect(() => {
      this.progreso.revision();
      untracked(() => this.programar());
    });
    this.doc.defaultView?.addEventListener('online', () => this.programar());
  }

  /** Debe llamarse desde un clic: Google abre su propia ventana para pedir la cuenta. */
  async entrar(): Promise<void> {
    if (!this.disponible || this.estado() === 'entrando') return;
    this.estado.set('entrando');
    this.mensaje.set('');
    try {
      await this.pedirFicha();
      await this.abrirCuenta();
      await this.sincronizar();
    } catch (e) {
      this.fallo(e);
    }
  }

  /** Guarda lo último, retira la ficha y olvida la cuenta. El avance sigue en este navegador. */
  async salir(): Promise<void> {
    if (this.fichaVigente()) await this.sincronizar();
    clearTimeout(this.temporizador);
    this.ficha = null;
    this.guardarCuenta(null);
    this.estado.set('fuera');
    this.mensaje.set('');
  }

  private programar(): void {
    const c = this.cuenta();
    if (!c || (c.base && mismoProgreso(this.local(), c.base))) return;
    clearTimeout(this.temporizador);
    if (!this.fichaVigente()) { this.estado.set('vencida'); return; }
    this.estado.set('pendiente');
    this.temporizador = setTimeout(() => void this.sincronizar(), ESPERA_MS);
  }

  /** Lee la nube, fusiona y escribe. Si llega otro cambio mientras tanto, repite al terminar. */
  sincronizar(): Promise<void> {
    if (this.enCurso) { this.otraVez = true; return this.enCurso; }
    this.enCurso = this.unaPasada()
      .catch(e => this.fallo(e))
      .finally(() => {
        this.enCurso = null;
        if (this.otraVez) { this.otraVez = false; this.programar(); }
      });
    return this.enCurso;
  }

  private async unaPasada(): Promise<void> {
    const cuenta = this.cuenta();
    if (!cuenta) return;
    this.estado.set('guardando');
    const { files } = await (await this.pedir(
      `${DRIVE}/files?spaces=appDataFolder&orderBy=createdTime&fields=files(id)&q=${encodeURIComponent(`name='${ARCHIVO}' and trashed=false`)}`)).json() as { files: { id: string }[] };
    let destino = files[0]?.id;
    let nube: CopiaProgreso | null = null;
    if (destino) {
      const texto = await (await this.pedir(`${DRIVE}/files/${encodeURIComponent(destino)}?alt=media`)).text();
      // Un archivo vacío (creación interrumpida) cuenta como si no hubiera copia.
      nube = texto.trim() ? this.progreso.parseBackup(texto) : null;
    }
    const local = this.local();
    const final = nube ? fusionarProgreso(local, nube, cuenta.base) : local;
    if (!mismoProgreso(final, local)) this.progreso.importProgress(JSON.stringify(final));
    if (!nube || !mismoProgreso(final, nube)) {
      if (!destino) {
        destino = ((await (await this.pedir(`${DRIVE}/files?fields=id`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: ARCHIVO, parents: ['appDataFolder'], mimeType: 'application/json' }),
        })).json()) as { id: string }).id;
      }
      await this.pedir(`${SUBIDA}/${encodeURIComponent(destino)}?uploadType=media`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(final),
      });
    }
    this.guardarCuenta({ ...cuenta, base: final });
    this.estado.set('guardado');
    this.mensaje.set('');
    // Lo que cambió mientras se subía entra en la siguiente pasada.
    if (!mismoProgreso(this.local(), final)) this.otraVez = true;
  }

  /** Identifica la cuenta. Si en este navegador estaba otra persona, aparta su avance: no se mezclan. */
  private async abrirCuenta(): Promise<void> {
    const { user } = await (await this.pedir(`${DRIVE}/about?fields=user(permissionId,emailAddress)`)).json() as
      { user: { permissionId: string; emailAddress?: string } };
    const anterior = this.cuenta() ?? this.leer(ULTIMA_KEY);
    if (anterior && anterior.id !== user.permissionId) {
      this.doc.defaultView?.localStorage.setItem(APARTADO_KEY + anterior.id, JSON.stringify({ cuenta: anterior, copia: this.local() }));
      const guardado = this.doc.defaultView?.localStorage.getItem(APARTADO_KEY + user.permissionId);
      const suyo = guardado ? JSON.parse(guardado) as { cuenta: CuentaGuardada; copia: CopiaProgreso } : null;
      this.progreso.importProgress(JSON.stringify(suyo?.copia ?? { ...this.local(), tracks: {}, gamification: { xp: 0, badges: [], reviews: [], activity: {} } }));
      this.guardarCuenta(suyo?.cuenta ?? { id: user.permissionId, correo: user.emailAddress ?? '', base: null });
      return;
    }
    this.guardarCuenta({ id: user.permissionId, correo: user.emailAddress ?? '', base: anterior?.base ?? null });
  }

  private async pedirFicha(): Promise<void> {
    const google = await this.cargarGoogle();
    await new Promise<void>((bien, mal) => {
      google.accounts.oauth2.initTokenClient({
        client_id: this.clienteId, scope: PERMISO,
        callback: f => {
          if (f.error || !f.access_token) { mal(new Error('Google no dio acceso.')); return; }
          if (!f.scope?.split(' ').includes(PERMISO)) { mal(new Error('Falta el permiso para guardar tu avance. Marca la casilla al entrar.')); return; }
          this.ficha = { valor: f.access_token, vence: Date.now() + (Number(f.expires_in ?? 3600) - 60) * 1000 };
          bien();
        },
        error_callback: e => mal(new Error(e.type === 'popup_failed_to_open'
          ? 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes de esta página.'
          : 'Se cerró la ventana de Google antes de terminar.')),
      }).requestAccessToken({ prompt: '', ...(this.correo() ? { login_hint: this.correo() } : {}) });
    });
  }

  private cargarGoogle(): Promise<GoogleCuentas> {
    const ventana = this.doc.defaultView as (Window & { google?: GoogleCuentas }) | null;
    if (ventana?.google?.accounts?.oauth2) return Promise.resolve(ventana.google);
    return new Promise((bien, mal) => {
      const s = this.doc.createElement('script');
      s.src = LIBRERIA; s.async = true;
      s.onload = () => ventana?.google ? bien(ventana.google) : mal(new Error('No se pudo abrir Google.'));
      s.onerror = () => { s.remove(); mal(new Error('No se pudo abrir Google. Revisa tu conexión.')); };
      this.doc.head.appendChild(s);
    });
  }

  private async pedir(url: string, opciones: RequestInit = {}): Promise<Response> {
    if (!this.fichaVigente()) throw new FichaVencida();
    const r = await fetch(url, { ...opciones, headers: { ...opciones.headers, Authorization: `Bearer ${this.ficha!.valor}` } });
    if (r.status === 401) { this.ficha = null; throw new FichaVencida(); }
    if (!r.ok) throw new Error(`Google Drive respondió ${r.status}. Tu avance sigue guardado en este navegador.`);
    return r;
  }

  private fallo(e: unknown): void {
    if (e instanceof FichaVencida) { this.estado.set('vencida'); return; }
    if (e instanceof TypeError || this.doc.defaultView?.navigator.onLine === false) { this.estado.set('sin-conexion'); return; }
    this.estado.set(this.cuenta() ? 'error' : 'fuera');
    this.mensaje.set(e instanceof Error ? e.message : 'No se pudo guardar.');
  }

  private fichaVigente(): boolean { return !!this.ficha && this.ficha.vence > Date.now(); }
  private local(): CopiaProgreso { return JSON.parse(this.progreso.exportProgress()) as CopiaProgreso; }

  private leer(clave: string): CuentaGuardada | null {
    try {
      const c = JSON.parse(this.doc.defaultView?.localStorage.getItem(clave) ?? 'null') as CuentaGuardada | null;
      return c && typeof c.id === 'string' ? c : null;
    } catch { return null; }
  }

  private guardarCuenta(c: CuentaGuardada | null): void {
    this.cuenta.set(c);
    try {
      if (c) {
        this.doc.defaultView?.localStorage.setItem(CUENTA_KEY, JSON.stringify(c));
        this.doc.defaultView?.localStorage.setItem(ULTIMA_KEY, JSON.stringify(c));
      }
      else this.doc.defaultView?.localStorage.removeItem(CUENTA_KEY);
    } catch { /* sin espacio: la próxima vez se fusiona sin base */ }
  }
}
