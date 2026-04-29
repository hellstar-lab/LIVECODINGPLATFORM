# Stage 1: Build the application — cache bust: 2026-04-29
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn package -DskipTests

# Stage 2: Run the application
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Install language runtimes for interactive code execution
RUN apk add --no-cache \
    curl \
    python3 \
    nodejs \
    g++ \
    gcc \
    go \
    openjdk17-jdk

COPY --from=build /app/target/live-coding-platform-0.0.1-SNAPSHOT.jar app.jar

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s \
  CMD curl --fail http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["java", "-jar", "app.jar"]
