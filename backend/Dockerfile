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

# Certificate PDFs are rendered by Chrome's headless shell (Chrome for Testing), pinned to a known version.
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS chrome
ARG CHROME_VERSION=158.0.8127.36
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl unzip ca-certificates \
    && curl -fsSL -o /tmp/shell.zip \
       "https://storage.googleapis.com/chrome-for-testing-public/${CHROME_VERSION}/linux64/chrome-headless-shell-linux64.zip" \
    && unzip -q /tmp/shell.zip -d /opt \
    && mv /opt/chrome-headless-shell-linux64 /opt/chrome

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
# The headless shell's shared libraries on Ubuntu 24.04 (the .NET 10 base). No system fonts are needed: the
# certificate embeds its own (Cairo, Amiri).
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       ca-certificates tzdata fontconfig libasound2t64 libatk-bridge2.0-0t64 libatk1.0-0t64 libatspi2.0-0t64 libdbus-1-3 \
       libdrm2 libgbm1 libglib2.0-0t64 libnspr4 libnss3 libx11-6 libxcb1 libxcomposite1 libxdamage1 libxext6 \
       libxfixes3 libxi6 libxkbcommon0 libxrandr2 libxrender1 \
    && rm -rf /var/lib/apt/lists/*
COPY --from=chrome /opt/chrome /opt/chrome
WORKDIR /app
# The full publish folder, including ar/ and en/ resource satellites.
COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production \
    Pdf__ChromiumPath=/opt/chrome/chrome-headless-shell
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "Aiaetar.WebAPI.dll"]
