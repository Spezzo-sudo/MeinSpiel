# Backend-Roadmap

Stand: Auth- und Profil-Endpunkte sowie persistente Lobby-Flows (Erstellen/Beitreten/Verlassen/Starten) mit Prisma/SQLite sind vorhanden. Die nächsten Schritte fokussieren auf Robustheit, Postgres-Anbindung und Echtzeitfähigkeit.

## 1. Datenbank & Schema
- **Technologie**: PostgreSQL + Prisma (oder TypeORM) anbinden; `.env` um `DATABASE_URL` ergänzen (aktuell SQLite-Default).
- **Modelle**: `User/Player`, `Lobby`, `LobbyMember`, `GameSession`, `MapSeed` modellieren (Grundmodelle stehen).
- **Migrations**: `prisma migrate`-Workflow einrichten; Seed-Skript für lokale Testdaten bereitstellen (SQLite-Migration existiert).

## 2. Lobby- & Spielsession-Persistenz
- **Persistenz**: Lobby-Logik von In-Memory auf DB umstellen, inklusive Host-Wechsel, Kapazitätsprüfungen und Statuswechsel.
- **Sessions**: `start`-Flow mit persistiertem `mapSeed` und einfachem Match-State abspeichern.
- **Tests**: Integrationstests gegen eine lokale DB (idealerweise SQLite für CI, Postgres für Staging).

## 3. Observability & Qualität
- **Logging**: Strukturierte Request-Logs um Korrelation/Request-IDs erweitern; Fehlertelemetrie-Hooks vorsehen.
- **Sicherung**: Linting/Formatting-Setup (ESLint/Prettier) ergänzen; CI-Workflow für Lint + Tests.
- **Monitoring**: Health-/Readiness-Probes für Deployment; Metrik-Stub (z. B. Prometheus-Format) anlegen.

## 4. Auth-Härtung & Sicherheit
- **Rate-Limits**: Login/Register mit einfachen Limits schützen.
- **Passwort-Policies**: Mindestanforderungen dokumentieren, Reset-Flow vorbereiten.

## 5. Realtime-Vorbereitung
- **Transport**: WebSocket/Socket.IO-Schnittstelle skizzieren; Auth-Handshake definieren.
- **Events**: Lobby-Events (join/leave/start) als Grundlage für spätere Echtzeit-Updates vorbereiten.

Diese Roadmap dient als Leitplanke; kleinere Tickets können pro Abschnitt herausgelöst und inkrementell umgesetzt werden.
