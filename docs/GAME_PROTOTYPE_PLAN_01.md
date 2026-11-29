# Spiel-Prototyp 01 — Plan

**Stand:** 29. November 2026 · **Zuständig:** Claude (Code) · **Status:** vom Owner freigegeben am 29.11.2026 (mit Aufmerksamkeits-Anzeige, D-019); Version 0.1 umgesetzt

## Ziel

Eine erste **spielbare Szene** im Browser unter `/spiel/`, damit NIGHTSHIFT vom Werkzeug zum Spiel wird. Grundlage sind `docs/PROJECT_BRIEF.md` §3 (isometrischer Writer-Simulator, eigene Writer-Identität, Zeit und Risiko planen, fertige Arbeiten dokumentieren) und der Font-Generator (D-018) als Quelle der Grafiken.

Das ist ein Prototyp zum Ausprobieren, kein Release. Er ändert nichts an Editor, Archiv, Academy oder Font-Generator.

## Spielablauf (eine Nacht)

1. **Writer-Name** eingeben. Er wird im Browser gespeichert.
2. **Szene:** eine fiktive Straßenecke, isometrisch: Ziegelwand, Rolltor, Container, Brückenpfeiler, Bauzaun, Lieferwagen. Keine realen Orte, Marken oder Arbeiten realer Writer.
3. **Wand wählen** (Klick oder Tippen). Jede Wand hat eine Größe und eine Lage (ruhige Seitenstraße bis belebte Ecke).
4. **Format wählen:** Tag, Throw-up oder Piece. Der Font-Generator schlägt vier Varianten mit dem Writer-Namen vor; eine auswählen.
5. **Malen:** Die Arbeit erscheint Schritt für Schritt auf der Wand. Das kostet Spielzeit und Farbe:
   - Tag: kurz, 1 Dose
   - Throw-up: mittel, 2–3 Dosen
   - Piece: lang, 5–8 Dosen, nur auf großen Wänden
6. **Nachtuhr und Aufmerksamkeit:** Die Nacht endet um 5 Uhr. Jede Arbeit treibt einen Aufmerksamkeitswert hoch, an belebten Ecken stärker. Ist er voll, endet die Nacht sofort. Das ist eine abstrakte Spielmechanik, keine Anleitung.
7. **Bombing-Nacht** als eigener Modus: kurze Zeit, nur Tags und Throw-ups, Ziel möglichst viele Wände.
8. **Morgen:** Fotoübersicht der Nacht (Dokumentation der Arbeiten); der Verlauf der Nächte wird im Browser gespeichert. Punkte für Anzahl, Vielfalt und Sichtbarkeit; keine Bewertung von Stil oder Qualität.

## Technik

- `spiel/`: Seite mit Three.js (0.187, schon im Projekt), orthografische Kamera in isometrischer Ansicht, einfache Geometrie ohne externe Grafiken.
- Grafiken: Font-Generator erzeugt SVG → Canvas → Textur auf der Wandfläche. Die Fonts bleiben unverändert (D-018).
- `src/game/`: Spielzustand als reine, deterministische Logik (Zeit, Farbe, Aufmerksamkeit, Wände, Punkte), getrennt von der Darstellung und ohne DOM testbar.
- Speicher: `localStorage` für Writer-Name und den Verlauf der letzten 20 Nächte (Arbeiten und Punkte, ohne die Grafiken selbst), mit Fallback, wenn er nicht verfügbar ist. Die Fotos zeigt der Morgen-Bildschirm direkt.
- Bedienung mit Maus, Touch und Tastatur (Wände per Tab erreichbar), deutsche Oberfläche, reduzierte Bewegung respektiert.
- Tests: Unit-Tests für die Spiellogik, Browser-Check für Laden, Wand wählen, Malen, Nachtende.

## Nicht in Version 0.1

Figuren und Laufen, Polizei- oder Verfolgungs-KI, Crew, Stadtkarte, Sound, Tag/Nacht-Wechsel, Spielstände über mehrere Nächte, Anbindung des eigenen Buchstaben-Generators.

## Entscheidungen und offene Fragen

- Aufmerksamkeits-Anzeige: vom Owner gewünscht (29.11.2026).
- Offen: Setting. Der Brief nennt New York; der Prototyp bleibt neutral-fiktiv, bis das Setting entschieden ist.
- Offen: Balance der Kosten und Punkte. Die Werte in `src/game/night.js` sind erste Schätzungen.
