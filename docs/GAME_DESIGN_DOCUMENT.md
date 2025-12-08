# Game Design Document: Himmelsschmiede

**Untertitel:** Ein Steampunk-Strategiespiel auf schwebenden Inseln

**Version:** 1.0
**Stand:** 2025-12-08

---

## 1. Spielvision

> *In einer Welt, in der die Oberfläche längst im Nebel versunken ist, leben die Menschen auf schwebenden Inseln hoch über den Wolken. Mit Dampfkraft, Zahnrädern und Erfindergeist bauen sie fliegende Städte, schmieden Luftschiffe und erkunden den endlosen Himmel.*

**Himmelsschmiede** ist ein browserbasiertes Multiplayer-Strategiespiel im Stil von OGame/Die Stämme, aber mit einem einzigartigen Steampunk-Himmelsinseln-Setting. Spieler bauen ihre schwebende Insel aus, sammeln Ressourcen, erforschen Technologien und expandieren mit Luftschiffen zu neuen Inseln.

### Kern-Philosophie
- **Fröhlich & Abenteuerlich:** Warme Farben, einladende Atmosphäre (inspiriert von Clonk 4)
- **Logische Ressourcen:** Jede Ressource hat einen klaren, nachvollziehbaren Nutzen
- **Steampunk-Ästhetik:** Zahnräder, Dampf, Messing, viktorianische Elemente
- **Zugänglich:** Casual-freundlich mit Tiefe für engagierte Spieler

---

## 2. Kern-Gameplay-Loop

```
┌─────────────────────────────────────────────────────────────┐
│                    GAMEPLAY-LOOP                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   ┌──────────┐    ┌──────────┐    ┌──────────┐             │
│   │ SAMMELN  │───▶│  BAUEN   │───▶│ERFORSCHEN│             │
│   │Ressourcen│    │ Gebäude  │    │Technologie│            │
│   └────┬─────┘    └────┬─────┘    └─────┬────┘             │
│        │               │                │                   │
│        │               ▼                │                   │
│        │        ┌──────────┐            │                   │
│        └───────▶│EXPANDIEREN│◀──────────┘                   │
│                 │Luftschiffe│                               │
│                 │neue Inseln│                               │
│                 └─────┬────┘                                │
│                       │                                     │
│                       ▼                                     │
│                 ┌──────────┐                                │
│                 │ HANDELN  │                                │
│                 │& KÄMPFEN │                                │
│                 └──────────┘                                │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Täglicher Spielzyklus
1. **Morgens:** Ressourcen abholen, Bauprojekte starten
2. **Tagsüber:** Luftschiffe losschicken, Handel treiben
3. **Abends:** Fortschritt prüfen, nächste Schritte planen

---

## 3. Ressourcen-System

### Die vier Grundressourcen

| Ressource | Symbol | Herkunft | Verwendung |
|-----------|--------|----------|------------|
| **Wolkenerz** | �ite | Abbau aus schwebenden Felsen | Grundbaustoff, Gebäude, Rümpfe |
| **Ätherdampf** | ♨️ | Kondensation aus Wolken | Antrieb, Maschinen, Energie |
| **Kupferzahn** | ⚙️ | Verarbeitung in Schmieden | Mechanik, Zahnräder, Präzision |
| **Himmelsholz** | 🌳 | Ernte von Luftwurzelbäumen | Schiffsbau, Möbel, Strukturen |

### Ressourcen-Logik

```
Wolkenerz ──────────────────────▶ Fundament & Struktur
     │                              (Gebäude, Plattformen)
     │
     └──▶ Schmelze ──▶ Kupferzahn ──▶ Mechanik & Präzision
                                       (Zahnräder, Instrumente)

Ätherdampf ─────────────────────▶ Energie & Antrieb
                                   (Maschinen, Schiffe bewegen)

Himmelsholz ────────────────────▶ Organische Strukturen
                                   (Schiffsrümpfe, Ausbau)
```

### Ressourcen-Produktion pro Stunde (Basis Level 1)

| Gebäude | Produziert | Menge/h | Verbraucht |
|---------|------------|---------|------------|
| Erzschürfer | Wolkenerz | 30 | - |
| Wolkenfänger | Ätherdampf | 25 | - |
| Zahnradschmiede | Kupferzahn | 15 | 10 Wolkenerz |
| Baumgarten | Himmelsholz | 20 | 5 Ätherdampf |

### Lagerkapazität

Basis-Lager pro Ressource: **1.000 Einheiten**
Pro Lagerhallen-Level: **+500 Einheiten**

---

## 4. Gebäude-System

### Gebäude-Kategorien

#### Produktion (Ressourcen erzeugen)

| Gebäude | Funktion | Basis-Kosten | Bauzeit L1 |
|---------|----------|--------------|------------|
| **Erzschürfer** | Produziert Wolkenerz | 50E, 30H | 2 min |
| **Wolkenfänger** | Produziert Ätherdampf | 40E, 40H | 2 min |
| **Zahnradschmiede** | Wandelt Erz → Kupferzahn | 100E, 50D, 30H | 5 min |
| **Baumgarten** | Produziert Himmelsholz | 30E, 20D, 50H | 3 min |

#### Infrastruktur (Ermöglicher)

| Gebäude | Funktion | Basis-Kosten | Bauzeit L1 |
|---------|----------|--------------|------------|
| **Kommandozentrale** | Hauptgebäude, +Bauslots | 200E, 100D, 100K, 150H | 10 min |
| **Lagerhalle** | +500 Lagerkapazität/Level | 100E, 50H | 3 min |
| **Werkstatt** | Reduziert Bauzeit -3%/Level | 150E, 80D, 100K | 8 min |
| **Akademie** | Ermöglicht Forschung | 200E, 150D, 200K, 100H | 15 min |

#### Militär (Schiffe & Verteidigung)

| Gebäude | Funktion | Basis-Kosten | Bauzeit L1 |
|---------|----------|--------------|------------|
| **Luftwerft** | Baut Schiffe | 300E, 200D, 150K, 200H | 20 min |
| **Flakturm** | Stationäre Verteidigung | 150E, 100D, 80K | 10 min |
| **Radarstation** | Früherkennung +15min/Level | 100E, 150D, 200K | 12 min |

### Baukosten-Formel

```
Kosten(Level) = Basiskosten × 1.5^(Level-1)
Bauzeit(Level) = Basiszeit × 1.2^(Level-1) × (0.97^Werkstatt-Level)
```

**Beispiel Erzschürfer:**
- Level 1: 50E, 30H - 2 min
- Level 2: 75E, 45H - 2.4 min
- Level 5: 253E, 152H - 4.1 min
- Level 10: 1,924E, 1,154H - 10.3 min

### Gebäude-Abhängigkeiten

```
Kommandozentrale L1 ───┬──▶ Erzschürfer
                       ├──▶ Wolkenfänger
                       ├──▶ Baumgarten
                       └──▶ Lagerhalle

Kommandozentrale L3 ───┬──▶ Zahnradschmiede (benötigt Erzschürfer L2)
                       └──▶ Werkstatt

Kommandozentrale L5 ───┬──▶ Akademie (benötigt Werkstatt L3)
                       └──▶ Luftwerft (benötigt Zahnradschmiede L3)

Kommandozentrale L7 ───┬──▶ Radarstation (benötigt Akademie L2)
                       └──▶ Flakturm (benötigt Luftwerft L2)
```

---

## 5. Forschungs-Baum

### Forschungs-Kategorien

#### Dampftechnik (Effizienz)

| Forschung | Level | Effekt | Kosten |
|-----------|-------|--------|--------|
| Druckkessel | 1-10 | +5% Ätherdampf-Produktion/Level | 500E, 300D, 200K |
| Wärmeisolation | 1-5 | -3% Dampfverbrauch/Level | 400E, 600D, 300K |
| Hochdruckantrieb | 1-5 | +10% Schiffsgeschwindigkeit/Level | 800E, 500D, 400K |

#### Metallurgie (Produktion)

| Forschung | Level | Effekt | Kosten |
|-----------|-------|--------|--------|
| Erzveredelung | 1-10 | +5% Wolkenerz-Produktion/Level | 400E, 200D, 100K |
| Präzisionszahnräder | 1-5 | +8% Kupferzahn-Produktion/Level | 600E, 400D, 500K |
| Leichtbaulegierung | 1-5 | -5% Schiffsbaukosten/Level | 1000E, 800D, 600K |

#### Aeronautik (Schiffe)

| Forschung | Level | Effekt | Kosten |
|-----------|-------|--------|--------|
| Tragflächendesign | 1-10 | +50 Ladekapazität/Level | 500E, 400D, 300K, 400H |
| Panzerung | 1-10 | +5% Schiffs-HP/Level | 700E, 300D, 500K, 200H |
| Bewaffnung | 1-10 | +5% Schiffs-Angriff/Level | 600E, 400D, 600K, 300H |

#### Expansion (Neue Inseln)

| Forschung | Level | Effekt | Kosten |
|-----------|-------|--------|--------|
| Kartographie | 1-3 | Entdeckt weitere Inseln im Radar | 800E, 600D, 400K |
| Kolonisierung | 1 | Ermöglicht Siedlerschiffe | 2000E, 1500D, 1000K, 1500H |
| Terraforming | 1-5 | +10% Produktionsbonus neue Inseln | 1500E, 1200D, 800K |

---

## 6. Einheiten-System (Luftschiffe)

### Schiffsklassen

#### Transportschiffe

| Schiff | Ladekapazität | Geschwindigkeit | Kosten | Bauzeit |
|--------|---------------|-----------------|--------|---------|
| **Wolkenbarke** | 500 | 100 | 200E, 100D, 150H | 10 min |
| **Frachtzeppelin** | 2.000 | 60 | 500E, 300D, 400H | 30 min |
| **Handelskreuzer** | 5.000 | 80 | 1200E, 800D, 1000H | 1 h |

#### Kampfschiffe

| Schiff | Angriff | Verteidigung | HP | Kosten | Bauzeit |
|--------|---------|--------------|-----|--------|---------|
| **Aufklärer** | 10 | 5 | 50 | 100E, 50D, 50K | 5 min |
| **Kanonenboot** | 50 | 30 | 200 | 400E, 200D, 300K, 200H | 20 min |
| **Panzerzeppelin** | 150 | 100 | 800 | 1500E, 800D, 1000K, 600H | 1 h |
| **Schlachtkreuzer** | 400 | 200 | 2000 | 5000E, 3000D, 4000K, 2000H | 3 h |

#### Spezialschiffe

| Schiff | Funktion | Kosten | Bauzeit |
|--------|----------|--------|---------|
| **Siedlerschiff** | Kolonisiert neue Insel | 3000E, 2000D, 1500K, 3000H | 4 h |
| **Spionagedampfer** | Späht feindliche Inseln aus | 500E, 800D, 600K | 30 min |
| **Reparaturdampfer** | Repariert Flotte nach Kampf | 800E, 600D, 400K, 500H | 45 min |

### Schiffsbau-Voraussetzungen

```
Luftwerft L1 ──▶ Wolkenbarke, Aufklärer
Luftwerft L3 ──▶ Frachtzeppelin, Kanonenboot, Spionagedampfer
Luftwerft L5 ──▶ Handelskreuzer, Panzerzeppelin, Reparaturdampfer
Luftwerft L7 ──▶ Schlachtkreuzer
Luftwerft L10 + Kolonisierung ──▶ Siedlerschiff
```

---

## 7. Kampfsystem

### Kampf-Ablauf

1. **Angreifer sendet Flotte** (Reisezeit basierend auf Distanz)
2. **Verteidiger erhält Warnung** (basierend auf Radarstation-Level)
3. **Kampfrunden** werden berechnet (bis eine Seite zerstört)
4. **Überlebende Angreifer** plündern Ressourcen
5. **Trümmer** bleiben für Bergung zurück

### Kampfformel

```
Schadenswert = Angriff × (1 + Bewaffnung-Forschung × 0.05) × Zufallsfaktor(0.9-1.1)
Effektiver Schaden = Schadenswert - (Verteidigung × 0.5)
```

### Kampfrunden

Pro Runde:
1. Alle Einheiten feuern gleichzeitig
2. Schaden wird verteilt (gewichtet nach Trefferpunkten)
3. Zerstörte Einheiten werden entfernt
4. Nächste Runde, bis eine Seite vernichtet

### Plünderung

```
Maximale Beute = Verbleibende Ladekapazität der Angreifer
Verfügbare Beute = 50% der Ressourcen des Verteidigers
Tatsächliche Beute = min(Maximale Beute, Verfügbare Beute)
```

### Trümmerfeld

Nach jedem Kampf entstehen Trümmer:
- **30% der Schiffskosten** (Wolkenerz + Kupferzahn) werden zu Trümmern
- Trümmer können mit Frachtschiffen geborgen werden
- Trümmer verschwinden nach **24 Stunden**

---

## 8. Karten-System (Himmelskarte)

### Koordinaten-Schema

Das Universum besteht aus **Sektoren**, jeder Sektor enthält **Inseln**.

```
Koordinaten-Format: [Sektor]:[Insel]
Beispiel: 4:127 = Sektor 4, Insel 127

┌─────────────────────────────────────────────────────────────┐
│                    HIMMELSKARTE                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│    Sektor 1        Sektor 2        Sektor 3                │
│   ┌────────┐      ┌────────┐      ┌────────┐               │
│   │ ○  ●  ○│      │ ○  ○  ○│      │ ○  ○  ●│               │
│   │ ○  ○  ○│      │ ●  ○  ○│      │ ○  ○  ○│               │
│   │ ○  ○  ○│      │ ○  ○  ●│      │ ○  ○  ○│               │
│   └────────┘      └────────┘      └────────┘               │
│                                                             │
│   ● = Besiedelte Insel    ○ = Freie Insel                  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Insel-Typen

| Typ | Häufigkeit | Bonus |
|-----|------------|-------|
| **Standardinsel** | 60% | Keine Boni |
| **Erzreiche Insel** | 15% | +25% Wolkenerz |
| **Nebelinsel** | 10% | +25% Ätherdampf |
| **Waldinsel** | 10% | +25% Himmelsholz |
| **Schmiede-Insel** | 5% | +25% Kupferzahn |

### Distanz-Berechnung

```
Distanz = |Sektor1 - Sektor2| × 1000 + |Insel1 - Insel2| × 10
Flugzeit (Minuten) = Distanz / Schiffsgeschwindigkeit
```

**Beispiel:**
- Von 1:50 nach 1:60: Distanz = 100, Wolkenbarke (Geschw. 100): 1 min
- Von 1:50 nach 3:50: Distanz = 2000, Wolkenbarke: 20 min

---

## 9. Multiplayer-Features

### Allianzen (Gilden)

- **Gründung:** 5.000 Kupferzahn, 3 Mitglieder nötig
- **Maximale Größe:** 50 Spieler
- **Allianz-Boni:**
  - Gemeinsamer Chat
  - Koordinierte Angriffe (Flottensammlung)
  - Handelsrouten mit -10% Verbrauch
  - Allianz-Rangliste

### Nachrichten-System

- **Persönliche Nachrichten:** Spieler zu Spieler
- **Allianz-Chat:** Echtzeit für Mitglieder
- **Kampfberichte:** Automatisch nach Kämpfen
- **Spionageberichte:** Nach Spionagemissionen

### Handel

- **Direkter Handel:** Spieler schickt Ressourcen zu anderem Spieler
- **Marktplatz:** Angebote einstellen & annehmen (Phase 2)
- **Handelsgebühr:** 5% der transportierten Menge

---

## 10. Punkte & Ranglisten

### Punkteberechnung

```
Punkte = Gebäudepunkte + Forschungspunkte + Flottenpunkte

Gebäudepunkte = Summe(Baukosten aller Gebäude) / 1000
Forschungspunkte = Summe(Forschungskosten) / 1000
Flottenpunkte = Summe(Schiffskosten) / 1000
```

### Ranglisten

1. **Gesamtpunkte** - Alle Kategorien kombiniert
2. **Wirtschaft** - Nur Gebäude & Produktion
3. **Forschung** - Nur Forschungspunkte
4. **Militär** - Nur Flottenpunkte
5. **Allianz-Ranking** - Summe aller Mitglieder

---

## 11. Universum-Einstellungen

Jedes Universum kann unterschiedliche Geschwindigkeiten haben:

| Einstellung | Langsam | Normal | Schnell | Blitz |
|-------------|---------|--------|---------|-------|
| Geschwindigkeit | 0.5x | 1x | 2x | 5x |
| Bauzeit-Faktor | 2x | 1x | 0.5x | 0.2x |
| Produktion | 0.5x | 1x | 2x | 5x |
| Empfehlung | Casual | Standard | Aktiv | Event |

---

## 12. Farbpalette & Atmosphäre

### Haupt-Farbpalette (Clonk 4 inspiriert)

```css
/* Warme, einladende Farben */
--sky-gradient-top: #87CEEB;     /* Heller Himmel */
--sky-gradient-bottom: #F4A460;  /* Warmer Sonnenuntergang */

--copper-primary: #B87333;        /* Kupfer/Messing */
--copper-light: #CD853F;          /* Helles Kupfer */
--copper-dark: #8B4513;           /* Dunkles Bronze */

--steam-white: #F5F5F5;           /* Dampf */
--cloud-soft: #E8E4D9;            /* Weiche Wolken */

--wood-warm: #DEB887;             /* Warmes Holz */
--wood-dark: #8B7355;             /* Dunkles Holz */

--accent-gold: #FFD700;           /* Gold für Highlights */
--accent-teal: #20B2AA;           /* Türkis für Äther */

/* UI-Farben */
--bg-panel: rgba(139, 69, 19, 0.8);  /* Holzpaneel */
--text-primary: #F5F5DC;              /* Beige Text */
--text-secondary: #D2B48C;            /* Tan */
```

### Atmosphäre-Stichworte

- **Warme Nachmittagssonne** über den Wolken
- **Goldene Zahnräder** drehen sich sanft
- **Dampfwolken** steigen aus Schornsteinen
- **Abenteuerliche Entdeckerfreude**
- **Gemütliche viktorianische Werkstatt**

---

## 13. Technische Umsetzung

### Backend-Architektur

```
┌─────────────────────────────────────────────────────────────┐
│                    BACKEND SERVICES                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   universeService.ts  ──▶ Universum erstellen/verwalten    │
│   playerService.ts    ──▶ Spieler-Daten, Ressourcen        │
│   buildingService.ts  ──▶ Gebäude bauen/upgraden           │
│   researchService.ts  ──▶ Forschung starten/abschließen    │
│   fleetService.ts     ──▶ Schiffe bauen, Flotten senden    │
│   combatService.ts    ──▶ Kampfberechnung                  │
│   messageService.ts   ──▶ Nachrichten & Berichte           │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### API-Endpoints (Geplant)

```
POST   /universes              - Universum erstellen
GET    /universes              - Liste aller Universen
POST   /universes/:id/join     - Universum beitreten

GET    /player                 - Eigene Spielerdaten
GET    /player/resources       - Aktuelle Ressourcen (berechnet)
GET    /player/buildings       - Gebäude-Übersicht
POST   /player/buildings/:type/build - Gebäude bauen/upgraden

GET    /player/research        - Forschungs-Stand
POST   /player/research/:type/start - Forschung starten

GET    /player/fleet           - Eigene Schiffe
POST   /player/fleet/:type/build - Schiff bauen
POST   /player/fleet/send      - Flotte senden

GET    /map/sector/:id         - Sektor-Übersicht
GET    /map/island/:coord      - Insel-Details

GET    /messages               - Nachrichten abrufen
POST   /messages               - Nachricht senden

GET    /rankings/:type         - Rangliste abrufen
```

---

## 14. MVP-Scope (Phase 1)

### Enthalten im MVP

- [ ] 1 Universum (fest konfiguriert)
- [ ] 4 Ressourcen mit Produktion
- [ ] 6 Basis-Gebäude (Produktion + Lager + Kommandozentrale)
- [ ] Lazy Resource Calculation
- [ ] Bau-Queue (1 Gebäude gleichzeitig)
- [ ] Einfache Karte (1 Sektor, feste Inseln)
- [ ] Basis-Punkte-System
- [ ] WebSocket für Baufortschritt

### Nicht im MVP

- Kampfsystem (Phase 2)
- Schiffe & Flotten (Phase 2)
- Forschung (Phase 2)
- Allianzen (Phase 3)
- Handel (Phase 3)
- Mehrere Universen (Phase 3)

---

## Anhang: Ressourcen-Abkürzungen

| Kürzel | Ressource |
|--------|-----------|
| E | Wolkenerz |
| D | Ätherdampf |
| K | Kupferzahn |
| H | Himmelsholz |
