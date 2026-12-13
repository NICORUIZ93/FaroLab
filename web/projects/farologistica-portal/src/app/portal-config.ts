export interface PortalConfig {
  keycloakUrl: string;
  keycloakRealm: string;
  keycloakClientId: string;
  apiBaseUrl: string;
}

const overrides = (globalThis as { __FAROLOGISTICA_CONFIG__?: Partial<PortalConfig> })
  .__FAROLOGISTICA_CONFIG__;

export const PORTAL_CONFIG: PortalConfig = {
  keycloakUrl: overrides?.keycloakUrl ?? 'http://localhost:8180',
  keycloakRealm: overrides?.keycloakRealm ?? 'reparto',
  keycloakClientId: overrides?.keycloakClientId ?? 'farologistica-web',
  apiBaseUrl: overrides?.apiBaseUrl ?? 'http://localhost:8081',
};
