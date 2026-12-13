FROM eclipse-temurin:25-jdk AS build

WORKDIR /workspace
ARG MODULE
COPY gradlew gradlew.bat settings.gradle.kts build.gradle.kts ./
COPY gradle ./gradle
COPY conductores-service/build.gradle.kts ./conductores-service/
COPY pedidos-service/build.gradle.kts ./pedidos-service/
COPY . .
RUN chmod +x ./gradlew && ./gradlew ":${MODULE}:bootJar" --no-daemon

FROM eclipse-temurin:25-jre

WORKDIR /app
ARG MODULE
RUN groupadd --system app && useradd --system --gid app app
COPY --from=build --chown=app:app "/workspace/${MODULE}/build/libs/${MODULE}-0.0.1-SNAPSHOT.jar" /app/app.jar
USER app
EXPOSE 8081 8082
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
