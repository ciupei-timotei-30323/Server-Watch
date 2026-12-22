FROM node:26-alpine AS web-build
WORKDIR /src

COPY src/web/package.json src/web/package-lock.json ./web/
RUN cd web && npm ci
COPY src/web/ ./web/
RUN cd web && npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS publish
WORKDIR /src
COPY . .
COPY --from=web-build /src/Server/wwwroot ./src/Server/wwwroot
RUN dotnet restore src/Server/Server.csproj
RUN dotnet publish src/Server/Server.csproj \
    --configuration Release \
    --output /app/publish \
    --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "Server.dll"]
