import { LiveCodeConfig } from './codigo-vivo-model';

export const SB25_MAPSTRUCT_PORQUE: LiveCodeConfig = {
  title: 'Spring Boot 4 + MapStruct: mapeo en compilación sin reflexión',
  steps: [
    {
      caption: 'Error típico: escribir código manual tedioso de 20 getters/setters o usar mappers por reflexión en runtime (ModelMapper) con fallos silenciosos.',
      files: [{
        name: 'MapeoManualOInseguro.java',
        code: '// ✘ O tedioso de mantener o basado en reflexión lenta sin chequeo en javac\nreturn new PedidoResponse(p.getId(), p.getCliente(), p.getTotalCentavos(), "COP", p.getEstado());',
      }],
      active: 'MapeoManualOInseguro.java',
      output: {
        cmd: 'Al agregar un campo nuevo a PedidoResponse',
        lines: ['✘ Un mapper por reflexión deja el campo nuevo en null sin error en compilación'],
      },
    },
    {
      caption: 'Solución: MapStruct genera una clase Java simple (PedidoMapperImpl) al compilar, tan rápida como escribir `new PedidoResponse(...)` a mano.',
      files: [{
        name: 'PedidoMapper.java',
        code: '@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)\npublic interface PedidoMapper {\n    @Mapping(target = "moneda", constant = "COP")\n    PedidoResponse aResponse(PedidoInterno pedido);\n}',
      }],
      active: 'PedidoMapper.java',
      output: {
        cmd: 'gradle check',
        lines: ['✔ PedidoMapperImpl.java generado en compilación con 0 reflexión'],
      },
    },
  ],
};

export const SB25_MAPSTRUCT_ORDEN: LiveCodeConfig = {
  title: 'Spring Boot 4 + MapStruct: orden exacto de Lombok y MapStruct en Gradle',
  steps: [
    {
      caption: 'Error típico: declarar mapstruct-processor antes que lombok (o sin lombok-mapstruct-binding) impide que MapStruct vea los getters/builders generados.',
      files: [{
        name: 'build.gradle.kts',
        code: '// ✘ Orden invertido: MapStruct corre sin ver getCliente()/getId() de Lombok\nannotationProcessor("org.mapstruct:mapstruct-processor:1.6.3")\nannotationProcessor("org.projectlombok:lombok:1.18.42")',
      }],
      active: 'build.gradle.kts',
      output: {
        cmd: './gradlew compileJava',
        lines: ['✘ No property named "cliente" exists in source parameter(s) PedidoInterno'],
      },
    },
    {
      caption: 'Solución: declarar siempre Lombok primero, luego `lombok-mapstruct-binding:0.2.0`, y después `mapstruct-processor:1.6.3`.',
      files: [{
        name: 'build.gradle.kts',
        code: 'annotationProcessor("org.projectlombok:lombok:$lombokVersion")\nannotationProcessor("org.projectlombok:lombok-mapstruct-binding:0.2.0")\nannotationProcessor("org.mapstruct:mapstruct-processor:1.6.3")',
      }],
      active: 'build.gradle.kts',
      output: {
        cmd: 'gradle check',
        lines: ['✔ MapStruct lee los getters generados por Lombok y genera PedidoMapperImpl'],
      },
    },
  ],
};

export const SB25_MAPSTRUCT_MAPPER: LiveCodeConfig = {
  title: 'Spring Boot 4 + MapStruct: componentModel = "spring" y @Mapping constante',
  steps: [
    {
      caption: 'Sin `componentModel = "spring"`, el mapper solo existe con `Mappers.getMapper(...)` y Spring no puede inyectarlo en `PedidoService`.',
      files: [{
        name: 'PedidoMapperSinSpring.java',
        code: '@Mapper // ✘ Falta componentModel = "spring"\npublic interface PedidoMapper { ... }',
      }],
      active: 'PedidoMapperSinSpring.java',
      output: {
        cmd: './gradlew bootRun',
        lines: ['✘ NoSuchBeanDefinitionException: No qualifying bean of type \'PedidoMapper\' available'],
      },
    },
    {
      caption: 'Solución: `@Mapper(componentModel = "spring")` anota `PedidoMapperImpl` con `@Component` y `@Mapping(target = "moneda", constant = "COP")` fija el campo.',
      files: [{
        name: 'PedidoMapper.java',
        code: '@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)\npublic interface PedidoMapper {\n    @Mapping(target = "moneda", constant = "COP")\n    PedidoResponse aResponse(PedidoInterno pedido);\n}',
      }],
      active: 'PedidoMapper.java',
      output: {
        cmd: 'POST /api/pedidos en vivo',
        lines: ['✔ {"id":1,"cliente":"Ana Gómez","totalCentavos":18500,"moneda":"COP","estado":"CREADO"}'],
      },
    },
  ],
};

export const SB25_MAPSTRUCT_UNMAPPED: LiveCodeConfig = {
  title: 'Spring Boot 4 + MapStruct: blindar contratos con ReportingPolicy.ERROR',
  steps: [
    {
      caption: 'Error típico: el valor por defecto `ReportingPolicy.WARN` solo imprime un aviso que nadie lee cuando alguien agrega un campo al DTO sin mapearlo.',
      files: [{
        name: 'MapperPermisivo.java',
        code: '// ✘ moneda queda null si nadie recuerda añadir @Mapping\n@Mapper(componentModel = "spring")\npublic interface PedidoMapper { PedidoResponse aResponse(PedidoInterno pedido); }',
      }],
      active: 'MapperPermisivo.java',
      output: {
        cmd: 'Compilación con campo olvidado',
        lines: ['✘ Compila dejando dto.moneda() == null silenciosamente'],
      },
    },
    {
      caption: 'Solución corporativa: exigir `unmappedTargetPolicy = ReportingPolicy.ERROR` para que javac rompa el build si falta mapear cualquier campo destino.',
      files: [{
        name: 'PedidoMapper.java',
        code: '@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)\npublic interface PedidoMapper {\n    @Mapping(target = "moneda", constant = "COP")\n    PedidoResponse aResponse(PedidoInterno pedido);\n}',
      }],
      active: 'PedidoMapper.java',
      output: {
        cmd: 'Si quitas @Mapping(target = "moneda", ...)',
        lines: ['✘ error: Unmapped target property: "moneda" (compilación detenida a tiempo)'],
      },
    },
  ],
};

export const SB25_MAPSTRUCT_IMPL: LiveCodeConfig = {
  title: 'Spring Boot 4 + MapStruct: inspeccionar PedidoMapperImpl autogenerado',
  steps: [
    {
      caption: 'Qué puedes verificar en `build/generated/sources/annotationProcessor/`: código Java 100 % legible generado en compilación.',
      files: [{
        name: 'PedidoMapperTest.java',
        code: 'private final PedidoMapper mapper = Mappers.getMapper(PedidoMapper.class);\nPedidoResponse dto = mapper.aResponse(interno);\nassertEquals("COP", dto.moneda());',
      }],
      active: 'PedidoMapperTest.java',
      output: {
        cmd: 'gradle check',
        lines: ['✔ TEST-co.reparto.corp.PedidoMapperTest: tests="1" failures="0"'],
      },
    },
    {
      caption: 'Código exacto generado por MapStruct 1.6.3 en PedidoMapperImpl.java:',
      files: [{
        name: 'PedidoMapperImpl.java',
        code: '@Component\npublic class PedidoMapperImpl implements PedidoMapper {\n    public PedidoResponse aResponse(PedidoInterno pedido) {\n        if ( pedido == null ) return null;\n        String moneda = "COP";\n        return new PedidoResponse( pedido.getId(), pedido.getCliente(), pedido.getTotalCentavos(), moneda, pedido.getEstado() );\n    }\n}',
      }],
      active: 'PedidoMapperImpl.java',
      output: {
        cmd: 'Tiempo de ejecución en producción',
        lines: ['✔ Cero reflexión, cero proxies dinámicos: invocación directa a getters y constructor'],
      },
    },
  ],
};
