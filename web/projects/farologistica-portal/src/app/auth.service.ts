import { Injectable, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { PORTAL_CONFIG } from './portal-config';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly client = new Keycloak({
    url: PORTAL_CONFIG.keycloakUrl,
    realm: PORTAL_CONFIG.keycloakRealm,
    clientId: PORTAL_CONFIG.keycloakClientId,
  });
  private initPromise?: Promise<boolean>;

  readonly authenticated = signal(false);
  readonly username = signal('');
  readonly error = signal('');

  async initialize(): Promise<boolean> {
    if (!this.initPromise) {
      this.initPromise = this.client.init({
        onLoad: 'check-sso',
        checkLoginIframe: false,
        pkceMethod: 'S256',
      }).then(authenticated => {
        this.authenticated.set(authenticated);
        this.username.set(this.client.tokenParsed?.['preferred_username'] ?? '');
        this.error.set('');
        return authenticated;
      }).catch(error => {
        this.initPromise = undefined;
        this.error.set(`No se pudo conectar con Keycloak en ${PORTAL_CONFIG.keycloakUrl}.`);
        throw error;
      });
    }
    return this.initPromise;
  }

  async login(): Promise<void> {
    await this.initialize();
    await this.client.login();
  }

  async logout(): Promise<void> {
    await this.client.logout({ redirectUri: window.location.origin });
  }

  async accessToken(): Promise<string> {
    if (!await this.initialize() || !this.client.authenticated) {
      throw new Error('Inicia sesión antes de consultar los pedidos.');
    }
    await this.client.updateToken(30);
    if (!this.client.token) {
      throw new Error('Keycloak no entregó un token de acceso.');
    }
    return this.client.token;
  }
}
