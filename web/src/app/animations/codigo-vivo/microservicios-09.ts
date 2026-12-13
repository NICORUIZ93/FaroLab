import { LiveCodeConfig } from './codigo-vivo-model';

export const MS09_GATEWAY: LiveCodeConfig = {
  title: 'Spring Cloud Gateway: puerta única (:8080) sin lógica de negocio',
  steps: [
    {
      caption: 'Error típico: acoplar web y móvil a los puertos internos (:8081, :8082) rompe a todos los clientes si cambias la topología.',
      files: [{
        name: 'cliente-malo.ts',
        code: '// MAL: la app móvil conoce puertos y hosts internos\nfetch("http://10.0.2.15:8081/api/v1/productos");\nfetch("http://10.0.2.15:8082/api/v1/pedidos");',
      }],
      active: 'cliente-malo.ts',
      output: {
        cmd: 'Impacto al mover catalogo-service',
        lines: ['✘ Apps móviles en producción dejan de cargar hasta forzar actualización'],
      },
    },
    {
      caption: 'Solución: declarar rutas limpias por Path en gateway-service (:8080) manteniendo el borde delgado.',
      files: [{
        name: 'gateway-service/application.yml',
        code: 'server:\n  port: 8080\nspring:\n  cloud:\n    gateway:\n      routes:\n        - id: catalogo-route\n          uri: ${CATALOGO_URI:http://localhost:8081}\n          predicates:\n            - Path=/api/v1/productos/**\n        - id: pedidos-route\n          uri: ${PEDIDOS_URI:http://localhost:8082}\n          predicates:\n            - Path=/api/v1/pedidos/**',
      }],
      active: 'gateway-service/application.yml',
      output: {
        cmd: 'curl -s http://localhost:8080/api/v1/productos/CAF-001',
        lines: ['{"sku":"CAF-001","nombre":"Café Aurora 500g","precioCentavos":1490,"activo":true}'],
      },
    },
  ],
};

export const MS09_RATE_LIMIT: LiveCodeConfig = {
  title: 'Rate Limiting distribuido con Token Bucket en Redis (429)',
  steps: [
    {
      caption: 'Error típico: sin límite de borde, un bot que lanza 5.000 req/s agota el pool de conexiones de PostgreSQL.',
      files: [{
        name: 'Terminal',
        code: '$ ab -n 5000 -c 100 http://localhost:8080/api/v1/productos/CAF-001',
      }],
      active: 'Terminal',
      output: {
        cmd: 'Sin RequestRateLimiter',
        lines: [
          '✘ HikariPool-1 - Connection is not available, request timed out after 30000ms',
          '✘ HTTP/1.1 503 Service Unavailable para clientes legítimos',
        ],
      },
    },
    {
      caption: 'Solución: configurar RequestRateLimiter con Redis (replenishRate: 10, burstCapacity: 20) y KeyResolver por cliente.',
      files: [{
        name: 'application.yml',
        code: 'filters:\n  - name: RequestRateLimiter\n    args:\n      redis-rate-limiter.replenishRate: 10\n      redis-rate-limiter.burstCapacity: 20\n      key-resolver: "#{@clienteKeyResolver}"',
      }],
      active: 'application.yml',
      output: {
        cmd: 'Ráfaga que excede 20 peticiones',
        lines: [
          'HTTP/1.1 429 Too Many Requests',
          'X-RateLimit-Remaining: 0 (microservicios internos protegidos)',
        ],
      },
    },
  ],
};

export const MS09_BFF: LiveCodeConfig = {
  title: 'Patrón BFF: respuestas a medida para móvil sin inflar servicios internos',
  steps: [
    {
      caption: 'Error típico: añadir campos específicos de la app móvil dentro de catalogo-service ensucia el dominio compartido.',
      files: [{
        name: 'ProductoMalo.java',
        code: '// MAL: el servicio de dominio acoplado a la vista de iOS y Web\npublic record ProductoDto(String sku, String nombre,\n    String badgeIos, String bannerWebDesktop, String textoPush) {}',
      }],
      active: 'ProductoMalo.java',
      output: {
        cmd: 'Consecuencia en equipos',
        lines: ['✘ Cada cambio visual en móvil obliga a desplegar catalogo-service'],
      },
    },
    {
      caption: 'Solución: un BFF móvil agrega y recorta la respuesta (solo nombre, precio y stock) sin duplicar lógica de negocio.',
      files: [{
        name: 'MobileBffController.java',
        code: '@GetMapping("/bff/mobile/resumen/{sku}")\npublic ResumenMovil resumen(@PathVariable String sku) {\n    Producto p = catalogo.obtener(sku);\n    return new ResumenMovil(p.sku(), p.nombre(), p.precioCentavos());\n}',
      }],
      active: 'MobileBffController.java',
      output: {
        cmd: 'curl -s http://localhost:8080/bff/mobile/resumen/CAF-001',
        lines: ['{"sku":"CAF-001","nombre":"Café Aurora 500g","precioCentavos":1490}'],
      },
    },
  ],
};
