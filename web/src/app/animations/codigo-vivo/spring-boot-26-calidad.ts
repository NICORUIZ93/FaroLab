import { LiveCodeConfig } from './codigo-vivo-model';

export const SB26_CALIDAD_CI: LiveCodeConfig = {
  title: 'Spring Boot 4 + Calidad: integrar Spotless y Checkstyle en ./gradlew check',
  steps: [
    {
      caption: 'Error típico: depender de revisiones visuales humanas en Pull Requests deja entrar imports muertos, formatos distintos y bloques vacíos.',
      files: [{
        name: 'SinGuardianes.txt',
        code: '# ✘ Solo corre `test`: cada desarrollador formatea distinto y se cuelan imports no usados',
      }],
      active: 'SinGuardianes.txt',
      output: {
        cmd: './gradlew check',
        lines: ['✘ Los diffs se llenan de cambios de formato y deuda técnica silenciosa'],
      },
    },
    {
      caption: 'Solución: activar plugins `checkstyle` y `com.diffplug.spotless` para que `./gradlew check` valide todo automáticamente antes del merge.',
      files: [{
        name: 'build.gradle.kts',
        code: 'plugins {\n    java\n    checkstyle\n    id("com.diffplug.spotless") version "8.12.0"\n}',
      }],
      active: 'build.gradle.kts',
      output: {
        cmd: 'gradle check',
        lines: ['✔ spotLessJavaCheck + checkstyleMain + checkstyleTest + test en verde'],
      },
    },
  ],
};

export const SB26_SPOTLESS: LiveCodeConfig = {
  title: 'Spring Boot 4 + Spotless 8: formato reproducible y spotlessApply',
  steps: [
    {
      caption: 'Error típico: olvidar excluir `build/generated/` o acumular espacios finales e imports muertos rompe `spotlessCheck`.',
      files: [{
        name: 'PedidoService.java',
        code: 'import java.util.List; // ✘ Import sin usar añadido por error',
      }],
      active: 'PedidoService.java',
      output: {
        cmd: 'gradle check',
        lines: [
          '> Task :spotlessJavaCheck FAILED',
          '-import java.util.List;',
          'Run \'./gradlew spotlessApply\' to fix all violations.',
        ],
      },
    },
    {
      caption: 'Solución: ejecutar `gradle spotlessApply` para corregir automáticamente formato, espacios y imports en `src/**/*.java`.',
      files: [{
        name: 'build.gradle.kts',
        code: 'spotless {\n    java {\n        target("src/**/*.java") // Excluye build/generated/ de MapStruct\n        leadingTabsToSpaces(4)\n        removeUnusedImports()\n        trimTrailingWhitespace()\n        endWithNewline()\n    }\n}',
      }],
      active: 'build.gradle.kts',
      output: {
        cmd: 'gradle spotlessApply && gradle check',
        lines: [
          '> Task :spotlessJavaApply',
          '✔ BUILD SUCCESSFUL (8 actionable tasks)',
        ],
      },
    },
  ],
};

export const SB26_CHECKSTYLE: LiveCodeConfig = {
  title: 'Spring Boot 4 + Checkstyle: reglas corporativas con maxWarnings = 0',
  steps: [
    {
      caption: 'Error típico: dejar `ignoreFailures = true` o `maxWarnings` alto convierte a Checkstyle en un reporte decorativo que nadie corrige.',
      files: [{
        name: 'PedidoService.java',
        code: 'import java.util.List; // ✘ Checkstyle reporta [UnusedImports]',
      }],
      active: 'PedidoService.java',
      output: {
        cmd: 'gradle checkstyleMain',
        lines: [
          '> Task :checkstyleMain FAILED',
          '[ant:checkstyle] [ERROR] PedidoService.java:7:8: Importación no usada - java.util.List. [UnusedImports]',
        ],
      },
    },
    {
      caption: 'Solución: fijar `maxWarnings = 0` y reglas concisas en `config/checkstyle/checkstyle.xml` (LineLength, UnusedImports, EmptyBlock, NeedBraces).',
      files: [{
        name: 'config/checkstyle/checkstyle.xml',
        code: '<module name="TreeWalker">\n    <module name="UnusedImports"/>\n    <module name="EmptyBlock"/>\n    <module name="NeedBraces"/>\n</module>',
      }],
      active: 'config/checkstyle/checkstyle.xml',
      output: {
        cmd: 'gradle check',
        lines: ['✔ > Task :checkstyleMain PASSED (0 violations)'],
      },
    },
  ],
};

export const SB26_SONARQUBE: LiveCodeConfig = {
  title: 'Spring Boot 4 + SonarQube: Quality Gates en GitHub Actions',
  steps: [
    {
      caption: 'Limitación local: Spotless y Checkstyle vigilan estilo sintáctico, pero no detectan deuda acumulada, duplicación entre archivos ni cobertura histórica.',
      files: [{
        name: 'SoloEstilo.txt',
        code: '# ✘ Sin análisis continuo de Quality Gate:\n# - Código duplicado entre servicios\n# - Bugs potenciales o secretos olvidados',
      }],
      active: 'SoloEstilo.txt',
      output: {
        cmd: 'Revisión de seguridad y deuda técnica',
        lines: ['✘ Sin historial de calidad ni bloqueo automático si cae la cobertura en PRs'],
      },
    },
    {
      caption: 'Solución: añadir paso `sonar` con plugin `org.sonarqube` en GitHub Actions protegido por `-Dsonar.qualitygate.wait=true`.',
      files: [{
        name: '.github/workflows/ci-calidad.yml',
        code: '- name: Checkstyle, Spotless, Tests y SonarQube Quality Gate\n  env:\n    SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}\n  run: ./gradlew check sonar -Dsonar.qualitygate.wait=true',
      }],
      active: '.github/workflows/ci-calidad.yml',
      output: {
        cmd: 'Flujo CI completo',
        lines: ['✔ Bloquea el merge si falla test, Spotless, Checkstyle o el Quality Gate de Sonar'],
      },
    },
  ],
};

export const SB26_CALIDAD_VIVO: LiveCodeConfig = {
  title: 'Spring Boot 4 + Calidad: ciclo real fallo → spotlessApply → check en verde',
  steps: [
    {
      caption: 'Paso 1: introducimos un import sin usar en PedidoService.java y corremos `gradle check`.',
      files: [{
        name: 'ciclo-fallo.sh',
        code: 'gradle check',
      }],
      active: 'ciclo-fallo.sh',
      output: {
        cmd: 'gradle check',
        lines: [
          'Execution failed for task \':spotlessJavaCheck\'',
          'Execution failed for task \':checkstyleMain\' [UnusedImports]',
          'BUILD FAILED (2 failures)',
        ],
      },
    },
    {
      caption: 'Paso 2: reparamos con `gradle spotlessApply` y volvemos a validar toda la cadena con `gradle check`.',
      files: [{
        name: 'ciclo-verde.sh',
        code: 'gradle spotlessApply && gradle check',
      }],
      active: 'ciclo-verde.sh',
      output: {
        cmd: 'gradle spotlessApply && gradle check',
        lines: [
          '> Task :spotlessJavaApply',
          '> Task :spotlessCheck',
          '> Task :test',
          '> Task :checkstyleMain',
          '✔ BUILD SUCCESSFUL in 1s',
        ],
      },
    },
  ],
};
