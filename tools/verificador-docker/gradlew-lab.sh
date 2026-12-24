#!/bin/bash
# Pone en el laboratorio un gradlew que usa el Gradle de esta máquina (el alumno usa el de su proyecto) y Java 25
d=~/labs/spring-microservices/aurora/balanceo; mkdir -p "$d"
printf '#!/bin/bash\nJAVA_HOME=%s exec gradle -Porg.gradle.java.installations.paths=%s "$@"\n' "${JDK_GRADLE:-/usr/lib/jvm/java-21-openjdk-amd64}" "${JDK25:-/opt/jdk25}" > "$d/gradlew"
chmod +x "$d/gradlew"
