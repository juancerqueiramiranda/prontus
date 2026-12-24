FROM maven:3.9-eclipse-temurin-21 AS montar
WORKDIR /obra
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

FROM eclipse-temurin:21-jre
RUN useradd --system prontus
USER prontus
COPY --from=montar /obra/target/prontus-api.jar /app/prontus-api.jar
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/prontus-api.jar"]
