# syntax=docker/dockerfile:1
FROM eclipse-temurin:25-jdk AS build

WORKDIR /workspace
ARG MODULE
COPY gradlew gradlew.bat settings.gradle.kts build.gradle.kts ./
COPY gradle ./gradle
COPY conductores-service/build.gradle.kts ./conductores-service/
COPY pedidos-service/build.gradle.kts ./pedidos-service/
COPY . .
# Caché de Gradle compartida entre las imágenes que Compose construye a la vez (pedidos, conductores,
# evidence-worker). «locked» hace que una espere a la otra y reutilice lo ya descargado: así no se piden
# las mismas dependencias tres veces a Maven Central, que responde 429 (Too Many Requests) en CI.
RUN --mount=type=cache,target=/root/.gradle,sharing=locked \
    chmod +x ./gradlew && ./gradlew ":${MODULE}:bootJar" --no-daemon

FROM eclipse-temurin:25-jre

WORKDIR /app
ARG MODULE
RUN groupadd --system app && useradd --system --gid app app
COPY --from=build --chown=app:app "/workspace/${MODULE}/build/libs/${MODULE}-0.0.1-SNAPSHOT.jar" /app/app.jar
USER app
EXPOSE 8081 8082
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
