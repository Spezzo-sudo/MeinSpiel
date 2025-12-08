# Backend Status-Analyse

**Stand:** 2025-12-08
**Version:** 1.0

---

## Zusammenfassung

Das MeinSpiel-Backend befindet sich bei **ca. 15-20% des Entwicklungswegs** für ein vollständiges Strategiespiel. Die Auth- und Lobby-Basis ist solide implementiert, jedoch fehlen sämtliche spielspezifischen Kernmechaniken.

```
┌─────────────────────────────────────────────────────────────┐
│                    FORTSCHRITT ÜBERSICHT                    │
├─────────────────────────────────────────────────────────────┤
│  ████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  15-20%          │
│                                                             │
│  ✅ Infrastruktur & Auth    ░░ Spielmechaniken fehlen      │
└─────────────────────────────────────────────────────────────┘
```

---

## 1. Aktueller Stand - Was existiert bereits?

### ✅ Vollständig implementiert

| Bereich | Status | Details |
|---------|--------|---------|
| **Auth-System** | ✅ Fertig | Register, Login, JWT, Profil-Update |
| **Datenbank** | ✅ Basis | Prisma + SQLite, Migration-Setup |
| **Lobby-System** | ✅ Fertig | Create, Join, Leave, Start, Host-Wechsel |
| **API-Struktur** | ✅ Solide | Express, Middleware, Validation (Zod) |
| **Logging** | ✅ Gut | Pino + Request-IDs, strukturierte Logs |
| **Testing** | ✅ Vorhanden | Vitest + Supertest, ~70% Coverage |
| **DevOps** | ✅ Basis | Docker Multi-Stage, .env-Handling |
| **TypeScript** | ✅ Strikt | Volle Typisierung, kein `any` |

### Codebase-Metriken

```
Quellcode:     ~540 Zeilen (13 TypeScript-Dateien)
Tests:         3 Test-Dateien, 8 Tests
Modelle:       3 (User, Lobby, LobbyMember)
Endpoints:     9 REST-Endpunkte
Abhängigkeiten: 15 (Produktion) + 12 (Entwicklung)
```

### Aktuelle Datenbankstruktur

```prisma
model User {
  id           String   @id @default(uuid())
  email        String   @unique
  passwordHash String
  displayName  String?
  avatarUrl    String?
  createdAt    DateTime @default(now())
}

model Lobby {
  id         String   @id @default(uuid())
  name       String
  hostId     String
  maxPlayers Int      @default(4)
  status     String   @default("open")  // "open" | "started"
  mapSeed    String?
  createdAt  DateTime @default(now())
  startedAt  DateTime?
}

model LobbyMember {
  id       String   @id @default(uuid())
  lobbyId  String
  userId   String
  role     String   @default("member")  // "host" | "member"
  joinedAt DateTime @default(now())
  @@unique([lobbyId, userId])
}
```

---

## 2. Was für ein Strategiespiel fehlt

### ❌ Fehlende Kernmechaniken

```
┌─────────────────────────────────────────────────────────────┐
│                    FEHLENDE KOMPONENTEN                     │
├─────────────────────────────────────────────────────────────┤
│  • Ressourcen-System (Produktion, Lager, Kosten)            │
│  • Gebäude-System (Typen, Stufen, Bauzeiten)                │
│  • Forschungs-/Tech-Baum                                    │
│  • Einheiten-System (Truppen/Schiffe)                       │
│  • Kampf-Logik (Angriff, Verteidigung, Berechnungen)        │
│  • Karten-/Koordinaten-System                               │
│  • Tick-basierte Produktion (Cron-Jobs)                     │
│  • WebSocket für Echtzeit-Updates                           │
│  • Punkte-System & Ranglisten                               │
│  • Nachrichten & Allianz-System                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Kritikpunkte & Verbesserungspotential

### 🔴 Konzeptionelle Probleme

#### Problem 1: Lobby ≠ Universum/Welt

Das aktuelle Lobby-System passt nicht zu OGame/Die Stämme-artigen Spielen:

| Aktuell (Lobby) | Benötigt (Universum) |
|-----------------|----------------------|
| Temporäre Räume | Persistente Welten |
| Spieler treten bei & verlassen | Spieler bleiben dauerhaft |
| "Start"-Aktion beginnt Spiel | Spiel läuft kontinuierlich |
| Alle starten gleichzeitig | Spieler können jederzeit beitreten |

**Empfehlung:** Das Lobby-System kann für Match-basierte Modi behalten werden, aber ein paralleles Universe-System ist erforderlich.

#### Problem 2: mapSeed ohne Map

```typescript
// Aktuell wird ein Seed generiert...
mapSeed: randomUUID()
// ...aber es gibt keine Map-Generierung, keine Koordinaten, keine Planeten/Dörfer
```

#### Problem 3: Fehlende Spieler-Entität

Der `User` ist nur für Auth gedacht. Es fehlt eine `Player`-Entität mit:
- Ressourcen (Holz, Stein, Eisen / Metall, Kristall, Deuterium)
- Punkte
- Koordinaten/Position
- Gebäude-Referenzen
- Universum-Zugehörigkeit

### 🟡 Code-Qualität Verbesserungen

**Positiv:**
- ✅ Saubere Trennung (Routes → Services → DB)
- ✅ TypeScript konsequent
- ✅ Validation mit Zod
- ✅ Tests vorhanden
- ✅ Transaktionssicherheit bei DB-Operationen

**Verbesserungswürdig:**

```typescript
// 1. Magic Strings statt Enums
status: 'open' | 'started'
// Besser:
enum LobbyStatus { OPEN = 'open', STARTED = 'started' }

// 2. Keine Error-Klassen
if (!lobby) return 'NOT_FOUND' as const;
// Besser:
throw new NotFoundError('Lobby not found');

// 3. serializeUser ist fragil
export function serializeUser(user: { passwordHash?: string | null } & Record<string, unknown>)
// Besser: Explizites PublicUser Interface
```

---

## 4. Empfohlene Schema-Erweiterung

### Neues Universe/Player-Schema

```prisma
model Universe {
  id          String   @id @default(uuid())
  name        String
  speed       Float    @default(1.0)  // Spielgeschwindigkeit
  createdAt   DateTime @default(now())
  players     Player[]
  settings    Json     // Flexible Konfiguration
}

model Player {
  id          String    @id @default(uuid())
  userId      String
  universeId  String
  user        User      @relation(fields: [userId], references: [id])
  universe    Universe  @relation(fields: [universeId], references: [id])

  // Ressourcen
  resource1   Float     @default(500)   // z.B. Holz/Metall
  resource2   Float     @default(500)   // z.B. Stein/Kristall
  resource3   Float     @default(0)     // z.B. Eisen/Deuterium

  // Position
  coordX      Int
  coordY      Int

  points      Int       @default(0)
  lastUpdate  DateTime  @default(now())  // Für Ressourcen-Berechnung

  buildings   Building[]

  @@unique([universeId, coordX, coordY])
  @@unique([userId, universeId])
}

model Building {
  id        String   @id @default(uuid())
  playerId  String
  player    Player   @relation(fields: [playerId], references: [id])
  type      String   // z.B. 'mine_1', 'headquarters'
  level     Int      @default(1)

  @@unique([playerId, type])
}

model BuildQueue {
  id           String   @id @default(uuid())
  playerId     String
  buildingType String
  targetLevel  Int
  startedAt    DateTime @default(now())
  completesAt  DateTime
}
```

---

## 5. Offene Design-Entscheidungen

Bevor weitere Entwicklung stattfindet, sollten folgende Fragen geklärt werden:

### Spielmodus
- [ ] Runden-basiert (z.B. 4 Wochen, dann Reset) oder persistent?
- [ ] PvP-fokussiert oder auch PvE-Elemente?
- [ ] Solo spielbar oder Allianz-Pflicht?

### Geschwindigkeit
- [ ] Casual-freundlich (lange Bauzeiten, wenig Micromanagement)?
- [ ] Hardcore (schnelle Zyklen, ständige Aktivität nötig)?
- [ ] Konfigurierbar pro Universum?

### Kampfsystem
- [ ] OGame-Style (Flotten treffen aufeinander, eine Berechnung)?
- [ ] Die-Stämme-Style (Truppen erobern Dörfer)?
- [ ] Echtzeit oder rundenbasiert?

### Map-Design
- [ ] 2D-Grid (Die Stämme)?
- [ ] Galaxie/System/Position (OGame)?
- [ ] Freie Positionierung auf einer Weltkarte?

### Siegbedingung
- [ ] Keine (Sandbox)?
- [ ] Punkteziel?
- [ ] Dominanz (X% der Karte kontrollieren)?

---

## 6. Priorisierter Aktionsplan

### PHASE 1: Kern-Mechaniken
```
├── [ ] Game Design Document erstellen
├── [ ] Universe/Player-Schema implementieren
├── [ ] Ressourcen-System (Lazy Calculation)
├── [ ] Gebäude-System (5-6 Basis-Gebäude)
└── [ ] Bau-Queue mit Zeitberechnung
```

### PHASE 2: Spielwelt
```
├── [ ] Koordinaten-/Map-System
├── [ ] Spieler-Positionierung bei Join
├── [ ] Nachbarschafts-Abfragen
└── [ ] Basis-Punkte-System
```

### PHASE 3: Interaktion
```
├── [ ] WebSocket-Setup
├── [ ] Echtzeit-Updates für Baufortschritt
├── [ ] Nachrichten-System
└── [ ] Allianz-Grundgerüst
```

### PHASE 4: Frontend-Start (parallel ab Phase 2)
```
├── [ ] Vite + React + TypeScript Setup
├── [ ] Auth-Flow (Login/Register)
├── [ ] Dashboard mit Ressourcen-Anzeige
├── [ ] Gebäude-Übersicht mit Bau-Button
└── [ ] Map-Ansicht (einfache Version)
```

---

## 7. Empfehlungen

### Sofortige Maßnahmen

1. **Game Design Document erstellen** - Bevor weiterer Code geschrieben wird, sollten die Design-Fragen aus Abschnitt 5 geklärt werden.

2. **Spielkonfiguration zentralisieren** - Eine `gameConfig.ts` mit Gebäude-/Einheiten-Definitionen anlegen:

```typescript
// Beispiel: gameConfig.ts
export const BUILDINGS = {
  HEADQUARTERS: {
    id: 'headquarters',
    name: 'Hauptquartier',
    baseCost: { resource1: 100, resource2: 50, resource3: 0 },
    costFactor: 1.5,
    baseTime: 60,
    effects: { buildSpeed: 0.95 }
  },
  MINE_1: {
    id: 'mine_1',
    name: 'Ressourcenmine 1',
    baseCost: { resource1: 60, resource2: 15, resource3: 0 },
    production: { resource1: 30 },
    productionFactor: 1.1
  }
} as const;
```

3. **Lazy Calculation für Ressourcen** - Ressourcen bei jedem Zugriff berechnen statt Cron-Jobs:

```typescript
export async function getPlayerResources(playerId: string) {
  const player = await prisma.player.findUnique({ where: { id: playerId }});
  const hoursSinceUpdate = (Date.now() - player.lastUpdate.getTime()) / 3600000;
  const production = await calculateHourlyProduction(playerId);

  return {
    resource1: player.resource1 + (production.resource1 * hoursSinceUpdate),
    resource2: player.resource2 + (production.resource2 * hoursSinceUpdate),
    resource3: player.resource3 + (production.resource3 * hoursSinceUpdate),
  };
}
```

### Langfristige Empfehlungen

- **Error-Klassen einführen** für bessere Fehlerbehandlung
- **Enums statt Magic Strings** für Status-Werte
- **PostgreSQL** für Produktion konfigurieren
- **Rate-Limiting** für Auth-Endpoints
- **WebSocket-Layer** mit Socket.IO vorbereiten

---

## 8. Fazit

Das Backend hat eine **solide technische Grundlage** mit gut strukturiertem Code, ordentlicher Testabdeckung und modernen Best Practices. Der Auth- und Lobby-Bereich ist produktionsbereit.

**Jedoch:** Für ein vollwertiges Strategiespiel im Stil von OGame oder Die Stämme fehlt noch der Großteil der Arbeit - insbesondere:
- Spielwelt-Konzept (Universe statt Lobby)
- Ressourcen- & Gebäudesystem
- Kampfmechanik
- Echtzeit-Updates

**Nächster Schritt:** Game Design Document erstellen, um die offenen Fragen zu klären, bevor weitere Implementierung erfolgt.
