import { LiveCodeConfig } from './codigo-vivo-model';

export const J13_JPMS_MODULE_INFO: LiveCodeConfig = {
  title: 'Java 25 + JPMS: module-info.java, requires y encapsulación fuerte',
  steps: [
    {
      caption: 'Error típico: declarar requires aurora.api cuando aurora.api olvidó exportar com.aurora.api impide compilar el módulo consumidor.',
      files: [{
        name: 'aurora.api/module-info.java',
        code: 'module aurora.api {\n    // ✘ Falta exports com.aurora.api;\n}',
      }],
      active: 'aurora.api/module-info.java',
      output: {
        cmd: 'javac --module-path out/aurora.api ...',
        lines: ['✘ error: package com.aurora.api is declared in module aurora.api, which does not export it'],
      },
    },
    {
      caption: 'Solución: exportar explícitamente solo los paquetes públicos en module-info.java (exports) dejando ocultos los paquetes internos.',
      files: [{
        name: 'aurora.api/module-info.java',
        code: 'module aurora.api {\n    exports com.aurora.api;\n}',
      }],
      active: 'aurora.api/module-info.java',
      output: {
        cmd: 'javac -d out/aurora.api aurora.api/module-info.java ...',
        lines: ['✔ Compilado aurora.api con frontera pública controlada'],
      },
    },
  ],
};

export const J13_JPMS_MODULE_PATH: LiveCodeConfig = {
  title: 'Java 25 + JPMS: ejecutar JARs modulares con --module-path',
  steps: [
    {
      caption: 'Error típico: lanzar módulos Java 25 usando --class-path ignora module-info.java y rompe el descubrimiento de proveedores provides/uses.',
      files: [{
        name: 'EjecucionClasspath.sh',
        code: '# ✘ Tratar módulos como classpath plano ignora ServiceLoader modular\njava -cp mods/* com.aurora.app.MotorPreciosApp',
      }],
      active: 'EjecucionClasspath.sh',
      output: {
        cmd: 'java -cp mods/* com.aurora.app.MotorPreciosApp',
        lines: ['✘ Plugins detectados vía ServiceLoader: 0 (no leyó module-info provides/uses)'],
      },
    },
    {
      caption: 'Solución: arrancar con --module-path mods --module aurora.app/com.aurora.app.MotorPreciosApp.',
      files: [{
        name: 'EjecucionModular.sh',
        code: 'java --module-path mods --module aurora.app/com.aurora.app.MotorPreciosApp',
      }],
      active: 'EjecucionModular.sh',
      output: {
        cmd: 'java --module-path mods --module aurora.app/com.aurora.app.MotorPreciosApp',
        lines: [
          'Plugins detectados vía ServiceLoader: 1',
          ' - Aplicada [VIP-15%] -> 1700 centavos',
          'Precio final Tienda Aurora: 1700 centavos',
        ],
      },
    },
  ],
};

export const J13_SERVICELOADER: LiveCodeConfig = {
  title: 'Java 25 + JPMS: contrato uses / provides ... with ... con ServiceLoader',
  steps: [
    {
      caption: 'Error típico: llamar ServiceLoader.load(ReglaPrecio.class) sin declarar "uses com.aurora.api.ReglaPrecio;" en el módulo consumidor.',
      files: [{
        name: 'aurora.app/module-info.java',
        code: 'module aurora.app {\n    requires aurora.api;\n    // ✘ Falta uses com.aurora.api.ReglaPrecio;\n}',
      }],
      active: 'aurora.app/module-info.java',
      output: {
        cmd: 'java --module-path mods --module aurora.app/com.aurora.app.MotorPreciosApp',
        lines: ['✘ ServiceConfigurationError: module aurora.app does not declare `uses com.aurora.api.ReglaPrecio`'],
      },
    },
    {
      caption: 'Solución: declarar uses en aurora.app y provides ... with ... en cada plugin sin que el núcleo importe ninguna clase concreta.',
      files: [{
        name: 'module-info.java (app y plugin)',
        code: '// En aurora.app:\nmodule aurora.app { requires aurora.api; uses com.aurora.api.ReglaPrecio; }\n\n// En aurora.plugin.vip:\nmodule aurora.plugin.vip { requires aurora.api; provides com.aurora.api.ReglaPrecio with com.aurora.plugin.vip.ReglaVip; }',
      }],
      active: 'module-info.java (app y plugin)',
      output: {
        cmd: 'ServiceLoader.load(ReglaPrecio.class)',
        lines: ['✔ Núcleo 100% desacoplado de las implementaciones concretas'],
      },
    },
  ],
};

export const J13_PLUGIN_CALIENTE: LiveCodeConfig = {
  title: 'Java 25 + JPMS: añadir un plugin JAR en caliente sin recompilar aurora.app',
  steps: [
    {
      caption: 'Estado inicial: la carpeta mods/ contiene aurora-api.jar, aurora-app.jar y únicamente aurora-plugin-vip.jar.',
      files: [{
        name: 'mods/',
        code: 'mods/\n├── aurora-api.jar\n├── aurora-app.jar\n└── aurora-plugin-vip.jar',
      }],
      active: 'mods/',
      output: {
        cmd: 'java --module-path mods --module aurora.app/com.aurora.app.MotorPreciosApp',
        lines: [
          'Plugins detectados vía ServiceLoader: 1',
          ' - Aplicada [VIP-15%] -> 1700 centavos',
          'Precio final Tienda Aurora: 1700 centavos',
        ],
      },
    },
    {
      caption: 'Solución: copiar aurora-plugin-navidad.jar al --module-path SIN recompilar aurora.app ni aurora.api; ServiceLoader lo descubre al vuelo.',
      files: [{
        name: 'mods_all/',
        code: 'mods_all/\n├── aurora-api.jar\n├── aurora-app.jar\n├── aurora-plugin-vip.jar\n└── aurora-plugin-navidad.jar  # Añadido sin tocar aurora.app',
      }],
      active: 'mods_all/',
      output: {
        cmd: 'java --module-path mods_all --module aurora.app/com.aurora.app.MotorPreciosApp',
        lines: [
          'Plugins detectados vía ServiceLoader: 2',
          ' - Aplicada [NAVIDAD-100] -> 1900 centavos',
          ' - Aplicada [VIP-15%] -> 1615 centavos',
          'Precio final Tienda Aurora: 1615 centavos',
        ],
      },
    },
  ],
};
