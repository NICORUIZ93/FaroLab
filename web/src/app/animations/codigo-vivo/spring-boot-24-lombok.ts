import { LiveCodeConfig } from './codigo-vivo-model';

export const SB24_LOMBOK_RECORD: LiveCodeConfig = {
  title: 'Spring Boot 4 + Lombok: cuándo usar record nativo vs Lombok',
  steps: [
    {
      caption: 'Error típico: instalar Lombok para escribir @Value/@Data en simples DTOs de entrada/salida que Java 25 ya resuelve nativamente con record.',
      files: [{
        name: 'DtoInnecesario.java',
        code: '// ✘ Redundante en Java 25: un record nativo es inmutable sin procesador de anotaciones\n@Value public class PedidoDto { Long id; String cliente; }',
      }],
      active: 'DtoInnecesario.java',
      output: {
        cmd: 'Criterio Java 25',
        lines: ['✘ Dependes de un procesador externo para algo que el lenguaje ya trae nativo'],
      },
    },
    {
      caption: 'Solución: usar record para DTOs inmutables (CrearPedidoRequest, PedidoResponse) y reservar Lombok para @Slf4j/@RequiredArgsConstructor/@Builder.',
      files: [{
        name: 'CrearPedidoRequest.java',
        code: '// ✔ DTOs con record nativo (sin Lombok)\npublic record CrearPedidoRequest(@NotBlank String cliente, @Positive long totalCentavos) {}\n\n// ✔ Servicios con Lombok seguro\n@Slf4j @Service @RequiredArgsConstructor\npublic class PedidoService { private final PedidoMapper mapper; ... }',
      }],
      active: 'CrearPedidoRequest.java',
      output: {
        cmd: 'gradle check',
        lines: ['✔ Código limpio, sin boilerplate ni dependencia de Lombok en los DTOs'],
      },
    },
  ],
};

export const SB24_LOMBOK_GRADLE: LiveCodeConfig = {
  title: 'Spring Boot 4 + Lombok: configurar Lombok 1.18.42 en Gradle con JDK 25',
  steps: [
    {
      caption: 'Error típico: usar Lombok viejo (<1.18.40) o declararlo con implementation() falla en Java 25 y ensucia el JAR final con una librería solo de compilación.',
      files: [{
        name: 'build.gradle.kts',
        code: '// ✘ Versión vieja incompatible con OpenJDK 25 y sin annotationProcessor\nimplementation("org.projectlombok:lombok:1.18.30")',
      }],
      active: 'build.gradle.kts',
      output: {
        cmd: './gradlew compileJava',
        lines: ['✘ TypeTag :: UNKNOWN / ExceptionInInitializerError con javac de Java 25'],
      },
    },
    {
      caption: 'Solución: fijar Lombok 1.18.42 en compileOnly + annotationProcessor (y testCompileOnly/testAnnotationProcessor).',
      files: [{
        name: 'build.gradle.kts',
        code: 'val lombokVersion = "1.18.42"\ncompileOnly("org.projectlombok:lombok:$lombokVersion")\nannotationProcessor("org.projectlombok:lombok:$lombokVersion")\ntestCompileOnly("org.projectlombok:lombok:$lombokVersion")\ntestAnnotationProcessor("org.projectlombok:lombok:$lombokVersion")',
      }],
      active: 'build.gradle.kts',
      output: {
        cmd: 'gradle check',
        lines: ['✔ Compila en OpenJDK 25.0.5.1 y no empaqueta Lombok dentro del JAR de producción'],
      },
    },
  ],
};

export const SB24_LOMBOK_SEGURAS: LiveCodeConfig = {
  title: 'Spring Boot 4 + Lombok: @Slf4j, @RequiredArgsConstructor y @Builder en servicios',
  steps: [
    {
      caption: 'Antes: repetir LoggerFactory.getLogger(MiClase.class) y constructores manuales de 6 dependencias en cada servicio corporativo.',
      files: [{
        name: 'ServicioVerboso.java',
        code: 'private static final Logger log = LoggerFactory.getLogger(PedidoService.class);\nprivate final PedidoMapper mapper;\npublic PedidoService(PedidoMapper mapper) { this.mapper = mapper; }',
      }],
      active: 'ServicioVerboso.java',
      output: {
        cmd: 'Repetición en 40 servicios',
        lines: ['Cada nueva dependencia `final` exige editar el constructor manualmente'],
      },
    },
    {
      caption: 'Solución corporativa segura: @Slf4j inyecta `log`, @RequiredArgsConstructor genera el constructor único que Spring inyecta sin @Autowired.',
      files: [{
        name: 'PedidoService.java',
        code: '@Slf4j\n@Service\n@RequiredArgsConstructor\npublic class PedidoService {\n    private final PedidoMapper mapper;\n    public PedidoResponse crear(CrearPedidoRequest request) { ... log.info("..."); }\n}',
      }],
      active: 'PedidoService.java',
      output: {
        cmd: 'POST /api/pedidos en vivo',
        lines: ['INFO --- co.reparto.corp.PedidoService : Pedido corporativo creado id=1 moneda=COP total=18500'],
      },
    },
  ],
};

export const SB24_LOMBOK_ENTITY: LiveCodeConfig = {
  title: 'Spring Boot 4 + Lombok: por qué NUNCA poner @Data en una @Entity JPA',
  steps: [
    {
      caption: 'Error típico: @Data genera toString() (toca relaciones LAZY causando LazyInitializationException) y equals/hashCode sobre campos mutables/ID null.',
      files: [{
        name: 'EntidadPeligrosa.java',
        code: '@Entity\n@Data // ✘ Genera equals/hashCode con id null y toString() que dispara SELECT LAZY\npublic class PedidoEntity { @Id Long id; @OneToMany List<Linea> lineas; }',
      }],
      active: 'EntidadPeligrosa.java',
      output: {
        cmd: 'Al loguear la entidad o meterla en un HashSet',
        lines: ['✘ LazyInitializationException en toString() o pérdida de elemento tras asignar @Id en commit'],
      },
    },
    {
      caption: 'Solución: en entidades JPA usa @Getter + @Setter puntuales (nunca @Data ni @EqualsAndHashCode automático), y en objetos internos usa @Getter + @Builder.',
      files: [{
        name: 'PedidoInterno.java',
        code: '@Getter\n@Builder\npublic class PedidoInterno {\n    private final Long id;\n    private final String cliente;\n    private final long totalCentavos;\n    private final String estado;\n}',
      }],
      active: 'PedidoInterno.java',
      output: {
        cmd: 'gradle test',
        lines: ['✔ PedidoMapperTest PASSED con PedidoInterno.builder() sin riesgo en Hibernate'],
      },
    },
  ],
};

export const SB24_LOMBOK_JAVAP: LiveCodeConfig = {
  title: 'Spring Boot 4 + Lombok: comprobar el bytecode real con javap -p',
  steps: [
    {
      caption: 'Duda habitual: "¿Es magia en tiempo de ejecución o reflexión?" No: Lombok transforma el árbol AST durante javac y desaparece en el JAR.',
      files: [{
        name: 'PedidoService.java',
        code: '@Slf4j @Service @RequiredArgsConstructor\npublic class PedidoService { private final PedidoMapper mapper; ... }',
      }],
      active: 'PedidoService.java',
      output: {
        cmd: 'Desensamblar el .class generado',
        lines: ['Veamos exactamente qué generó javac + Lombok en build/classes/'],
      },
    },
    {
      caption: 'Solución verificada con javap -p: el archivo .class contiene `private static final Logger log;` y `public PedidoService(PedidoMapper);`.',
      files: [{
        name: 'javap-salida.txt',
        code: '$ javap -p build/classes/java/main/co/reparto/corp/PedidoService.class',
      }],
      active: 'javap-salida.txt',
      output: {
        cmd: 'javap -p PedidoService.class',
        lines: [
          'private static final org.slf4j.Logger log;',
          'private final co.reparto.corp.PedidoMapper mapper;',
          'public co.reparto.corp.PedidoService(co.reparto.corp.PedidoMapper);',
        ],
      },
    },
  ],
};
