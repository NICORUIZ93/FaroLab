import { LiveCodeConfig } from './codigo-vivo-model';

export const J05_GRADLE_ESTRUCTURA: LiveCodeConfig = {
  title: 'Java 25 + Gradle: estructura estándar y toolchain en build.gradle.kts',
  steps: [
    {
      caption: 'Error típico: colocar clases Java en la raíz o en una carpeta src/ sin convención hace que Gradle ignore el código fuente al compilar.',
      files: [{
        name: 'EstructuraRota.txt',
        code: 'tienda-aurora/\n├── build.gradle.kts\n└── src/\n    └── CalculadoraPedido.java   // ✘ Gradle no busca aquí',
      }],
      active: 'EstructuraRota.txt',
      output: {
        cmd: './gradlew :dominio:compileJava',
        lines: ['> Task :dominio:compileJava NO-SOURCE (0 clases compiladas)'],
      },
    },
    {
      caption: 'Solución: respetar la convención src/main/java y fijar java.toolchain(25) en Kotlin DSL para que Gradle compile siempre con JDK 25.',
      files: [{
        name: 'dominio/build.gradle.kts',
        code: 'plugins {\n    `java-library`\n}\n\nrepositories { mavenCentral() }\n\njava {\n    toolchain { languageVersion = JavaLanguageVersion.of(25) }\n}',
      }],
      active: 'dominio/build.gradle.kts',
      output: {
        cmd: './gradlew :dominio:compileJava',
        lines: [
          '> Task :dominio:compileJava',
          '> Task :dominio:jar',
          '✔ BUILD SUCCESSFUL (src/main/java/com/aurora/dominio/*.java compilado)',
        ],
      },
    },
  ],
};

export const J05_GRADLE_WRAPPER: LiveCodeConfig = {
  title: 'Java 25 + Gradle: wrapper reproducible y dependencias transitivas',
  steps: [
    {
      caption: 'Error típico: depender de "gradle" instalado globalmente rompe compilaciones cuando un compañero o CI usa otra versión de Gradle.',
      files: [{
        name: 'gradle-sin-wrapper.sh',
        code: '// ✘ En máquina A funciona Gradle 9.9.4, pero en CI hay Gradle 7.6\ngradle build',
      }],
      active: 'gradle-sin-wrapper.sh',
      output: {
        cmd: 'gradle build (en máquina ajena)',
        lines: ['✘ Unsupported class file major version 69 (Gradle 7 no soporta JDK 25)'],
      },
    },
    {
      caption: 'Solución: generar el Wrapper (./gradlew) fijado en gradle-wrapper.properties e inspeccionar dependencias transitivas con :dependencies.',
      files: [{
        name: 'gradle/wrapper/gradle-wrapper.properties',
        code: 'distributionUrl=https\\://services.gradle.org/distributions/gradle-9.9.4-bin.zip',
      }],
      active: 'gradle/wrapper/gradle-wrapper.properties',
      output: {
        cmd: './gradlew --version && ./gradlew :app:dependencies --configuration runtimeClasspath',
        lines: [
          'Gradle 9.9.4 | Launcher JVM: 25.0.5.1',
          'runtimeClasspath - Runtime classpath of source set \'main\'.',
          '\\--- project \':dominio\'',
        ],
      },
    },
  ],
};

export const J05_GRADLE_RUN: LiveCodeConfig = {
  title: 'Java 25 + Gradle: plugin application, tareas personalizadas y ejecución en caliente',
  steps: [
    {
      caption: 'Error típico: usar el plugin java-library en el módulo ejecutable o olvidar application.mainClass impide lanzar la aplicación con Gradle.',
      files: [{
        name: 'app/build.gradle.kts',
        code: 'plugins { `java-library` } // ✘ No registra la tarea :run\n\n// Falta mainClass = "com.aurora.app.TiendaAuroraApp"',
      }],
      active: 'app/build.gradle.kts',
      output: {
        cmd: './gradlew :app:run',
        lines: ['✘ Task \'run\' not found in project \':app\'.'],
      },
    },
    {
      caption: 'Solución: aplicar el plugin application, declarar mainClass y registrar tareas propias como resumenProyecto para operar en vivo.',
      files: [{
        name: 'app/build.gradle.kts',
        code: 'plugins { application }\ndependencies { implementation(project(":dominio")) }\napplication { mainClass = "com.aurora.app.TiendaAuroraApp" }\n\ntasks.register("resumenProyecto") {\n    doLast { println("Subproyecto: ${project.name} -> ${application.mainClass.get()}") }\n}',
      }],
      active: 'app/build.gradle.kts',
      output: {
        cmd: './gradlew :app:run',
        lines: [
          '> Task :app:run',
          '[CORREO SIMULADO -> ana@tienda-aurora.co] Ref=TX-AUR-4102',
          'Recibo emitido: Recibo[referenciaPago=TX-AUR-4102, correoCliente=ana@tienda-aurora.co, totalCentavos=4102]',
          'Stock restante CAF-001: 8 | Stock restante PAN-002: 7',
        ],
      },
    },
  ],
};

export const J05_GRADLE_MULTIMODULO: LiveCodeConfig = {
  title: 'Java 25 + Gradle: arquitectura multi-módulo (:dominio y :app) acíclica',
  steps: [
    {
      caption: 'Error típico: mezclar consola/entrada en :dominio o hacer que :dominio dependa de :app crea un ciclo de compilación que Gradle rechaza.',
      files: [{
        name: 'CicloIlegal.kts',
        code: '// ✘ app depende de :dominio Y :dominio depende de :app\n// Circular dependency between tasks :dominio:compileJava and :app:compileJava',
      }],
      active: 'CicloIlegal.kts',
      output: {
        cmd: './gradlew build',
        lines: ['✘ Circular dependency between the following tasks: :app:compileJava <-> :dominio:compileJava'],
      },
    },
    {
      caption: 'Solución: declarar rootProject.name e include(":dominio", ":app") en settings.gradle.kts con dependencia unidireccional :app -> :dominio.',
      files: [{
        name: 'settings.gradle.kts',
        code: 'rootProject.name = "tienda-aurora"\ninclude(":dominio", ":app")\n\n// En app/build.gradle.kts:\n// implementation(project(":dominio"))',
      }],
      active: 'settings.gradle.kts',
      output: {
        cmd: './gradlew :app:resumenProyecto',
        lines: [
          '> Task :app:resumenProyecto',
          'Subproyecto: app (com.aurora:1.0.0)',
          'Clase principal: com.aurora.app.TiendaAuroraApp',
          'BUILD SUCCESSFUL in 310ms',
        ],
      },
    },
  ],
};

export const J05_GRADLE_VS_MAVEN: LiveCodeConfig = {
  title: 'Java 25 + Gradle: contraste práctico con Maven (pom.xml)',
  steps: [
    {
      caption: 'Error típico: copiar sintaxis XML de Maven dentro de build.gradle.kts o asumir que ./mvnw y ./gradlew leen el mismo archivo de configuración.',
      files: [{
        name: 'ConfusiónBuild.txt',
        code: '// ✘ Mezclar Maven y Gradle\n// Maven lee: pom.xml + .mvn/wrapper (comando ./mvnw test)\n// Gradle lee: settings.gradle.kts + build.gradle.kts (comando ./gradlew test)',
      }],
      active: 'ConfusiónBuild.txt',
      output: {
        cmd: 'Identificación de herramienta por archivo raíz',
        lines: ['✘ Si ejecutas mvn en un repo solo Gradle, Maven falla: there is no POM in this directory'],
      },
    },
    {
      caption: 'Solución: reconocer la equivalencia 1 a 1 entre Maven (XML declarativo estricto) y Gradle (Kotlin DSL programable con tareas incrementales).',
      files: [{
        name: 'EquivalenciaMavenGradle.txt',
        code: 'Maven (pom.xml)                   | Gradle (build.gradle.kts)\n----------------------------------+-------------------------------------\n<dependencies><dependency>        | dependencies { implementation(...) }\n./mvnw test / ./mvnw package      | ./gradlew test / ./gradlew build\n<modules><module>dominio</module> | include(":dominio", ":app")',
      }],
      active: 'EquivalenciaMavenGradle.txt',
      output: {
        cmd: 'Criterio en Tienda Aurora y Spring Boot',
        lines: ['✔ Mismo Maven Central y mismos JARs; Gradle destaca en builds incrementales y DSL tipado'],
      },
    },
  ],
};
