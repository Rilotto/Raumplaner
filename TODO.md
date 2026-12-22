# To-dos

## Einrichtung
- [ ] GitHub Pages einschalten (Settings → Pages → main / root)
- [ ] Am Tablet installieren und GitHub-Sync mit Token verbinden
- [ ] Alte Maße aus der Claude-Version exportieren und hier importieren

## Neues Design (Prototyp vom 21.12.2026, noch nicht online)
Fahrplan und Auswertung: Doc „Raumplaner – Neues Design und Fahrplan“. Nach dem Okay zum Prototyp:
- [ ] Phase 1 – Umstieg: neues Design in die echte App (Raumkarten, Blatt mit Reitern Raum/Einrichten/Ansicht, schwebende Aktionen, Katalog mit Suche und freiem Platz, Hinweisliste), Datenumwandlung, Sync und Teilen beibehalten
- [ ] Phase 2 – Möbel und Aufmaß: Höhe und Abstand zum Boden, Fronten (Türen, Schiebetüren, Schubladen, Klappen) mit Prüfung, Wandansicht, „Wand für Wand“, Vorschlag mit Fronten
- [ ] Phase 3 – Das ganze Haus: Etagenübersicht, Räume zusammenheften (Wanddicke wählbar), Räume drehen, Türen zwischen Räumen koppeln, Gesamtfläche, gemeinsames Datenformat mit dem Elektroplaner
- [ ] Phase 3b – Großes Update aus dem Prototyp (22.12.2026): Gesamtansicht als Startseite wie ein Grundriss (gemeinsame Wände, + an Außenwänden zum Anbauen, Zoom in den Raum und zurück), heller skandinavischer Look, Holzarten/Oberflächen (Eiche, Nussbaum, Weiß, Anthrazit), Böden (Parkett, Fliesen) und Wandfarben pro Wand
- [ ] 3D-Ansicht (three.js erst bei Bedarf laden): Puppenhaus, Licht an/aus in der Übersicht, Tageszeit-Regler mit Sonne durch die Fenster und Schatten, Fokus auf einen Raum mit durchsichtigem Rest, Kameraflüge zwischen Räumen, Möbel antippen öffnet sie, Qualität Sparsam/Schön
- [ ] Räume verbinden statt anheften (Prototyp 22.12.2026): Anker-Raum, jeder Raum hängt an genau einem Raum (am liebsten über die gemeinsame Tür), Lage nur daraus berechnet; Wände in echter Dicke (11,5 innen / 30 außen geschätzt, „gemessen“ markierbar), Nischen in der Außenwand, Plus an Türen und freien Wandstücken erst bei „Aufmaß fertig“, weitere Berührungen nur geprüft („passt“, „Maß prüfen“, „überlappt“)
- [ ] Später 3D: mehr Holzarten und Böden, Lampen als Möbel, Etagen übereinander, Foto-Export
- [ ] Phase 4 – Komfort: Gruppen und Sets, Mehrfachauswahl mit Ausrichten, Laufweg-Prüfung, Küchenzeilen-Assistent, Shop-Links, PDF mit Maßketten

## Als Nächstes
- [ ] Höhen für Möbel: Höhe und Montagehöhe (z. B. Hängeschrank), Überschneidung nur bei Überlappung in der Höhe, hängende Teile gestrichelt
- [ ] Wandansicht: Wand antippen → Ansicht von vorne mit Möbeln, Fenstern und Türen in echter Höhe
- [ ] Möbel gruppieren und als Set in der Bibliothek speichern (z. B. Esstisch mit 6 Stühlen)
- [ ] Mehrfachauswahl mit Ausrichten (bündig, gleiche Abstände)
- [ ] Laufweg-Prüfung: Warnung bei Durchgängen unter z. B. 70 cm

## Ideen für später
- [ ] Nischen auch in schrägen Wänden, Erker-Vorlagen (für andere Nutzer)
- [ ] Dachschrägen (mit Höhen: passt der Schrank darunter?)
- [ ] „Wand für Wand“ mit Winkeln und Diagonalmaß, Fotos und Notizen pro Wand
- [ ] Varianten nebeneinander vergleichen, Nur-Lese-Link für die Familie
- [ ] Verbindung zum Elektroplaner: Möbel als graue Unterlage dort, Schalter/Steckdosen/Licht hier nur zum Anschauen (eigenes Projekt)
### Möbel aus Shops (IKEA, XXXLutz, Poco …)
Keiner der Shops hat eine öffentliche Schnittstelle für Produktdaten. Deshalb lieber Lösungen, die mit jedem Shop funktionieren:
- [ ] Produktlink am Möbel speichern, Antippen öffnet die Shopseite
- [ ] Raumplaner im Android-Teilen-Menü: aus der Shop-App teilen → Möbel mit Name und Link wird angelegt; mitkopierte Maßangaben werden automatisch erkannt
- [ ] Vorlagen-Katalog mit gängigen Klassikern (z. B. PAX, MALM, KALLAX) und geprüften Standardmaßen
- [ ] Eher nicht: automatischer Import per Link – bräuchte einen eigenen Server, nutzt inoffizielle Schnittstellen und kann jederzeit kaputtgehen

## Erledigt
- [x] Fenster und Fenstertüren: Brüstungshöhe (0 = bodentief), Höhe, Rahmen, 1–3 Flügel (fest, Dreh, Drehkipp, Schiebe) mit Anschlag; Warnungen für bodentiefe Fenster und Flügel-Öffnungsbereiche
- [x] Nischen in geraden Wänden: per Wand oder „In Nische setzen“ an Fenster/Tür
- [x] Raumhöhe pro Raum, Hinweis wenn Fenster/Tür höher als der Raum
- [x] Türrahmen: Breite inkl. Rahmen + Rahmen je Seite, Türblatt und Schwenkbereich aus dem lichten Durchgang
- [x] Möbel fixieren; Heizkörper als eigene Art (bleibt beim Anordnen stehen, nichts Hohes davor)
- [x] Größe durch Ziehen als Option in den Einstellungen (standardmäßig aus)
- [x] Auto-Anordnung als neue Variante „Vorschlag“, mit „Anderen Vorschlag zeigen“
- [x] Größe per Griff am Möbel ändern
- [x] Maßband-Werkzeug
- [x] Plan als Bild speichern oder als PDF drucken, mit Möbelliste
- [x] Warnung, wenn Schrank oder Regal vor einem Fenster steht
- [x] Abstände zu Wand und Möbeln direkt eingeben, sanfteres Einrasten
- [x] GitHub-Sync, Offline-Modus, App-Manifest
- [x] Sicherung per Teilen-Menü (z. B. OneDrive)
