# Build: docker build -t aiaetar-api backend/
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Restore first so package layers cache independently of source changes.
COPY global.json Directory.Build.props Aiaetar.slnx ./
COPY Aiaetar.Data/Aiaetar.Data.csproj Aiaetar.Data/
COPY Aiaetar.Repository/Aiaetar.Repository.csproj Aiaetar.Repository/
COPY Aiaetar.Services/Aiaetar.Services.csproj Aiaetar.Services/
COPY Aiaetar.WebAPI/Aiaetar.WebAPI.csproj Aiaetar.WebAPI/
RUN dotnet restore Aiaetar.WebAPI/Aiaetar.WebAPI.csproj

COPY Aiaetar.Data/ Aiaetar.Data/
COPY Aiaetar.Repository/ Aiaetar.Repository/
COPY Aiaetar.Services/ Aiaetar.Services/
COPY Aiaetar.WebAPI/ Aiaetar.WebAPI/
RUN dotnet publish Aiaetar.WebAPI/Aiaetar.WebAPI.csproj -c Release -o /app/publish --no-restore

# Fail the build if the Arabic satellite assembly didn't publish (scaffold edge case 10).
RUN test -f /app/publish/ar/Aiaetar.Services.resources.dll

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
# The full publish folder, including ar/ and en/ resource satellites.
COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "Aiaetar.WebAPI.dll"]
