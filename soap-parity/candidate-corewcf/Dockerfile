# Build context: the soap-parity directory, as for reference-cxf. compose.yaml sets it.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY candidate-corewcf/CustomerService.csproj candidate-corewcf/
RUN dotnet restore candidate-corewcf/CustomerService.csproj
COPY candidate-corewcf/ candidate-corewcf/
RUN dotnet publish candidate-corewcf/CustomerService.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app/ /app/
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "/app/CustomerService.dll"]
