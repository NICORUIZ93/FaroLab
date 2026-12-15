import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 13 de Docker: imágenes reales. Probado el 15 dic 2026 con Docker Engine 29.10.1,
// Spring Boot 4.2.0 (Java 25), Angular 22.3.1, FastAPI 0.168.1 y Python 3.14: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK13_JAVA: LiveCodeConfig = {
  title: 'Docker: Spring Boot con Maven y capas separadas',
  steps: [
    {
      caption: 'Error típico: copiar el JAR entero. Cada cambio de una línea sube 22 MB otra vez.',
      files: [f('Dockerfile.ingenuo', 'FROM eclipse-temurin:25-jre-alpine', 'COPY target/aurora-api-java-1.0.0.jar /app.jar', 'ENTRYPOINT ["java", "-jar", "/app.jar"]')],
      active: 'Dockerfile.ingenuo',
      output: { cmd: '# dependencias y código viajan juntos en una sola capa', lines: ['22.3MB  COPY target/aurora-api-java-1.0.0.jar /app.jar'] },
    },
    {
      caption: 'Maven compila en su etapa y el JAR se separa en capas: dependencias, arrancador y aplicación.',
      files: [f('Dockerfile', 'FROM maven:3.9-eclipse-temurin-25-alpine AS build', 'WORKDIR /src', 'COPY pom.xml .', 'RUN --mount=type=cache,target=/root/.m2 mvn -q -B dependency:go-offline', 'COPY src ./src', 'RUN --mount=type=cache,target=/root/.m2 mvn -q -B package -DskipTests \\', ' && java -Djarmode=tools -jar target/aurora-api-java-1.0.0.jar extract --layers --launcher --destination /capas', '', 'FROM eclipse-temurin:25-jre-alpine', 'WORKDIR /app', 'RUN addgroup -S aurora && adduser -S -G aurora aurora', 'COPY --from=build /capas/dependencies/ ./', 'COPY --from=build /capas/spring-boot-loader/ ./', 'COPY --from=build /capas/snapshot-dependencies/ ./', 'COPY --from=build /capas/application/ ./', 'USER aurora', 'ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]')],
      active: 'Dockerfile',
      output: { cmd: "docker history aurora/api-java:1.0 --no-trunc --format '{{.Size}}\\t{{.CreatedBy}}' | grep 'COPY /capas'", lines: ['77.8kB\tCOPY /capas/application/ ./', '4.1kB\tCOPY /capas/snapshot-dependencies/ ./', '721kB\tCOPY /capas/spring-boot-loader/ ./', '22.2MB\tCOPY /capas/dependencies/ ./'] },
    },
    {
      caption: 'La API responde, corre como aurora y el healthcheck la marca healthy.',
      files: [f('terminal.sh', 'docker run -d --name aurora-api-java -p 8081:8080 aurora/api-java:1.0', 'curl -s localhost:8081/productos', 'docker exec aurora-api-java id')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['[{"id":1,"nombre":"Café de origen","precio":32000}]', 'uid=100(aurora) gid=101(aurora) groups=101(aurora)'] },
    },
  ],
};

export const DK13_ANGULAR: LiveCodeConfig = {
  title: 'Docker: Angular compilado con Node y servido por Nginx',
  steps: [
    {
      caption: 'Node solo compila; la imagen final lleva los archivos estáticos en nginx-unprivileged.',
      files: [f('Dockerfile', 'FROM node:26-alpine AS build', 'WORKDIR /app', 'COPY package.json package-lock.json ./', 'RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund', 'COPY . .', 'RUN npx ng build', '', 'FROM nginxinc/nginx-unprivileged:1.30-alpine', 'COPY nginx.conf /etc/nginx/conf.d/default.conf', 'COPY --from=build /app/dist/tienda-web/browser /usr/share/nginx/html', 'EXPOSE 8080')],
      active: 'Dockerfile',
      output: { cmd: "docker images aurora/web-angular:1.0 --format '{{.Repository}}:{{.Tag}}  {{.Size}}'", lines: ['aurora/web-angular:1.0  90.5MB'] },
    },
    {
      caption: 'Error típico: sin try_files, recargar en una ruta de Angular da 404.',
      files: [f('nginx.conf', 'server {', '    listen 8080;', '    root /usr/share/nginx/html;', '    index index.html;', '}')],
      active: 'nginx.conf',
      output: { cmd: "curl -s -o /dev/null -w 'ruta /carrito/3 → %{http_code}\\n' localhost:8083/carrito/3", lines: ['ruta /carrito/3 → 404'] },
    },
    {
      caption: 'try_files entrega index.html para las rutas, y los .js con hash se guardan un año.',
      files: [f('nginx.conf', 'server {', '    listen 8080;', '    root /usr/share/nginx/html;', '    index index.html;', '    location / {', '        try_files $uri $uri/ /index.html;', '    }', '    location ~* \\.(js|css|woff2?)$ {', '        add_header Cache-Control "public, max-age=31536000, immutable";', '    }', '}')],
      active: 'nginx.conf',
      output: { cmd: 'curl rutas y cabeceras', lines: ['ruta /carrito/3 → 200', 'Cache-Control: public, max-age=31536000, immutable', 'uid=101(nginx) gid=101(nginx) groups=101(nginx)'] },
    },
  ],
};

export const DK13_PYTHON: LiveCodeConfig = {
  title: 'Docker: FastAPI con un entorno virtual en dos etapas',
  steps: [
    {
      caption: 'El venv se arma en la etapa build; la final copia solo /venv y el código.',
      files: [f('Dockerfile', 'FROM python:3.14-slim AS build', 'RUN python -m venv /venv', 'ENV PATH="/venv/bin:$PATH"', 'COPY requirements.txt .', 'RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt', '', 'FROM python:3.14-slim', 'ENV PATH="/venv/bin:$PATH" PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1', 'COPY --from=build /venv /venv', 'WORKDIR /app', 'COPY main.py .', 'RUN useradd --system --uid 10001 aurora', 'USER 10001', 'CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]')],
      active: 'Dockerfile',
      output: { cmd: 'curl -s localhost:8082/productos; docker exec aurora-catalogo-py id', lines: ['[{"id":1,"nombre":"Café de origen","precio":32000}]', 'uid=10001(aurora) gid=999(aurora) groups=999(aurora)'] },
    },
    {
      caption: 'Error típico: --host 127.0.0.1. El healthcheck pasa por dentro, pero nadie entra desde fuera.',
      files: [f('Dockerfile', '# ✘ solo escucha dentro del contenedor', 'CMD ["uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000"]')],
      active: 'Dockerfile',
      output: { cmd: 'curl -s localhost:8082/productos', lines: ['curl: (56) Recv failure: Connection reset by peer'] },
    },
  ],
};

export const DK13_COMPOSE: LiveCodeConfig = {
  title: 'Docker: las tres imágenes con Compose y la JVM ajustada',
  steps: [
    {
      caption: 'Con 512 MB la JVM toma solo el 25 % para el heap: 128 MB.',
      files: [f('terminal.sh', "docker run --rm -m 512m --entrypoint java aurora/api-java:1.0 -XX:+PrintFlagsFinal -version | grep ' MaxHeapSize '")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['   size_t MaxHeapSize = 134217728   {product} {ergonomic}'] },
    },
    {
      caption: 'MaxRAMPercentage=75 por JAVA_TOOL_OPTIONS: 384 MB de heap.',
      files: [f('terminal.sh', "docker run --rm -m 512m -e JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=75 --entrypoint java aurora/api-java:1.0 -XX:+PrintFlagsFinal -version | grep ' MaxHeapSize '")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['   size_t MaxHeapSize = 402653184   {product} {ergonomic}'] },
    },
    {
      caption: 'Compose levanta las tres con límites de memoria y espera a que estén sanas.',
      files: [f('compose.yaml', 'name: aurora-imagenes', 'services:', '  api-java:', '    image: aurora/api-java:1.0', '    ports: ["8081:8080"]', '    mem_limit: 512m', '    environment:', '      JAVA_TOOL_OPTIONS: "-XX:MaxRAMPercentage=75"', '  catalogo-py:', '    image: aurora/catalogo-py:1.0', '    ports: ["8082:8000"]', '    mem_limit: 256m', '  web:', '    image: aurora/web-angular:1.0', '    ports: ["8083:8080"]', '    mem_limit: 64m')],
      active: 'compose.yaml',
      output: { cmd: "docker compose up -d --wait && docker compose ps --format '{{.Service}}\\t{{.Status}}'", lines: ['api-java\tUp (healthy)', 'catalogo-py\tUp (healthy)', 'web\tUp'] },
    },
  ],
};
