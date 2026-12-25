import { LiveCodeConfig } from './codigo-vivo-model';

export const SB27_FLYWAY_VS_AUTODDL: LiveCodeConfig = {
  title: 'Migraciones versionadas: Flyway en vez de hbm2ddl=update',
  steps: [
    {
      caption: 'Error típico: dejar que Hibernate cree/altere el esquema en producción con ddl-auto=update. Nadie sabe qué cambió ni se puede revertir.',
      files: [{
        name: 'application.yml',
        code: 'spring:\n  jpa:\n    hibernate:\n      ddl-auto: update   # MAL en produccion\n# el esquema lo decide Hibernate al vuelo, sin historial ni control',
      }],
      active: 'application.yml',
      output: {
        cmd: 'despliegue en prod',
        lines: ['✘ cambios de esquema impredecibles, sin versión ni vuelta atrás'],
      },
    },
    {
      caption: 'Solución: migraciones versionadas en archivos V1__, V2__. Flyway las aplica en orden y registra cuáles ya corrieron.',
      files: [
        {
          name: 'V1__crear_pedidos.sql',
          code: 'CREATE TABLE pedidos (id INT PRIMARY KEY, monto DECIMAL(10,2));',
        },
        {
          name: 'V2__agregar_estado.sql',
          code: "ALTER TABLE pedidos ADD COLUMN estado VARCHAR(20) DEFAULT 'NUEVO';",
        },
      ],
      active: 'V2__agregar_estado.sql',
      output: {
        cmd: './gradlew bootRun',
        lines: [
          'Successfully validated 2 migrations',
          'Migrating schema "PUBLIC" to version "1 - crear pedidos"',
          'Migrating schema "PUBLIC" to version "2 - agregar estado"',
          'Successfully applied 2 migrations, now at version v2',
        ],
      },
    },
  ],
};

export const SB27_FLYWAY_IDEMPOTENTE: LiveCodeConfig = {
  title: 'Despliegues seguros: migrar es idempotente',
  steps: [
    {
      caption: 'Pregunta: si la aplicación se reinicia, ¿se vuelven a aplicar las migraciones y se rompe la base?',
      files: [{
        name: 'application.properties',
        code: 'spring.datasource.url=jdbc:h2:file:./datos/reparto',
      }],
      active: 'application.properties',
      output: {
        cmd: './gradlew bootRun   # segunda vez',
        lines: ['¿vuelve a crear las tablas?'],
      },
    },
    {
      caption: 'Respuesta: Flyway consulta la tabla flyway_schema_history, ve que ya están aplicadas y no repite ninguna.',
      files: [{
        name: 'application.properties',
        code: 'spring.datasource.url=jdbc:h2:file:./datos/reparto',
      }],
      active: 'application.properties',
      output: {
        cmd: './gradlew bootRun',
        lines: [
          'Current version of schema "PUBLIC": 2',
          'Schema "PUBLIC" is up to date. No migration necessary.',
        ],
      },
    },
  ],
};
