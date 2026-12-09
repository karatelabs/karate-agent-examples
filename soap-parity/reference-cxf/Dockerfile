# Build context: the soap-parity directory (the WSDL lives in ../wsdl). compose.yaml sets it.
FROM maven:3.9.11-eclipse-temurin-21 AS build
WORKDIR /src
COPY wsdl/ wsdl/
COPY reference-cxf/pom.xml reference-cxf/
COPY reference-cxf/src/ reference-cxf/src/
RUN --mount=type=cache,target=/root/.m2 mvn -B -q -f reference-cxf/pom.xml package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /src/reference-cxf/target/app/ /app/
ENV PORT=8080
EXPOSE 8080
CMD ["java", "-jar", "/app/reference-cxf.jar"]
