# Raumplaner

Leichter Grundriss- und Möbelplaner in der Vogelperspektive, optimiert für Tablets.

## Nutzen
Seite in Chrome öffnen → Menü → „Zum Startbildschirm hinzufügen“. Danach startet der Planer wie eine App und funktioniert auch offline.

## Versionen
- **Neue Version** (Wurzel): Gesamtansicht als Grundriss, Räume über Türen verbinden, Wände in echter Dicke, gemeinsame Türen, 3D-Ansicht mit Tageslicht, Nordrichtung. Code in `js/`, `css/`, Schrift in `fonts/`, three.js als Ersatz offline in `vendor/` (sonst vom CDN, Version 0.149.0).
- **Alte Version** in `alt/`: der bisherige Stand vom 21.12.2026 mit GitHub-Sync. Erreichbar unter `…/Raumplaner/alt/` oder in der neuen Version über „…“ → „Alte Version“.

## Daten
- Jedes Gerät speichert lokal im Browser. Die neue Version nutzt den Speicher `raumplaner.v2` und übernimmt beim ersten Start einmalig die Räume der alten Version (`raumplaner.v1`). Die alte Version bleibt dabei unverändert.
- Sicherung: „…“ → „Sicherung“ → „Als Datei speichern“, z. B. nach OneDrive. Laden geht dort über „Datei laden“, auch mit Sicherungen der alten Version.
- Der GitHub-Sync gibt es bisher nur in der alten Version.

Dieses Repo enthält nur den Code, keine Raumdaten.
