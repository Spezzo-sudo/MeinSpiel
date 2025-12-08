# MeinSpiel

Backend- und Projektgrundlage für das Browsergame "MeinSpiel".

## Backend starten

Der Backend-Service liegt im Verzeichnis `backend` und basiert auf Node.js, TypeScript und Express.

Eine aktuelle Übersicht der geplanten Backend-Aufgaben findest du in `docs/ROADMAP.md`.

### Voraussetzungen
- Node.js 20+
- npm

### Lokale Entwicklung
```bash
cd backend
npm install
npm run prisma:migrate   # legt eine SQLite-DB an (DATABASE_URL anpassbar)
npm run dev
```
Der Server lauscht standardmäßig auf Port `3000` und bietet unter `/health` einen einfachen Health-Check. Authentifizierungs-Endpunkte stehen unter `/auth` sowie `/me` bereit (siehe unten). Lobbys und User werden mit Prisma in einer SQLite-DB (oder per `DATABASE_URL` angebundenen Datenbank) persistiert und können über `/lobbies` verwaltet werden.

Jede Anfrage erhält eine `X-Request-Id` (übernimmt vorhandene Header oder generiert eine neue), damit Logs und Responses korrelliert
werden können.

### Tests ausführen
```bash
cd backend
npm test
```

### Linting
```bash
cd backend
npm run lint
```

### Docker
```bash
cd backend
docker build -t meinspiel-backend .
docker run -p 3000:3000 --env-file .env.example meinspiel-backend
```

## Umgebungsvariablen
Die Datei `backend/.env.example` enthält die wichtigsten Variablen:
- `PORT` (Standard: 3000)
- `NODE_ENV` (development|test|production)
- `LOG_LEVEL` (z. B. info, debug)
- `JWT_SECRET` (Signatur-Key für Tokens, Standard: dev-secret-change-me)
- `JWT_EXPIRES_IN` (z. B. `1h`)

## Aktuelle Auth-Endpoints

| Route | Methode | Beschreibung |
| --- | --- | --- |
| `/auth/register` | POST | Registriert einen Nutzer mit `email`, `password`, optional `displayName`. |
| `/auth/login` | POST | Gibt bei korrekten Zugangsdaten einen JWT-Token und Profildaten zurück. |
| `/auth/logout` | POST | Beendet die Session clientseitig (kein Server-Status). |
| `/me` | GET | Gibt Profildaten für den übergebenen Bearer-Token zurück. |
| `/me` | PATCH | Aktualisiert `displayName`/`avatarUrl` für den eingeloggten Nutzer. |

Token-Übergabe erfolgt per `Authorization: Bearer <token>`.

## Lobby-Endpoints

| Route | Methode | Beschreibung |
| --- | --- | --- |
| `/lobbies` | POST | Erstellt eine Lobby (`name`, optional `maxPlayers`, Host = eingeloggter Nutzer). |
| `/lobbies` | GET | Listet offene Lobbys. |
| `/lobbies/:id/join` | POST | Tritt einer offenen Lobby bei. |
| `/lobbies/:id/leave` | POST | Verlässt eine Lobby; Host-Rolle wechselt zum nächsten Mitglied. |
| `/lobbies/:id/start` | POST | Startet die Lobby (nur Host), setzt Status `started` und generiert `mapSeed`. |
