# NIGHTSHIFT – Spieldesign 01: Echtzeit-Taktik im Graffiti-Genre

**Stand:** 29. November 2026 · **Zuständig:** Claude (Entwurf), Owner (Freigabe) · **Status:** Entwurf zur Owner-Freigabe
**Owner-Vorgaben vom 29.11.2026:** Spielgefühl wie ein Schleich- und Echtzeit-Taktikspiel (Genre-Vorbilder: Splinter Cell, Commandos, Company of Heroes) im Graffiti-Universum. Echtzeit mit Pause. Erster spielbarer Ausschnitt mit **einem** Writer. Setting der ersten Karte: **fiktives Zugdepot**.

Dieses Dokument ersetzt die Spielidee aus `GAME_PROTOTYPE_PLAN_01.md` (eine Nacht verwalten). Der Prototyp 0.1 unter `/spiel/` bleibt als Vorstufe online, bis der neue Ausschnitt ihn ablöst.

---

## 1. Worum es geht

Du steuerst einen Writer direkt durch eine isometrische Karte bei Nacht. Ziel ist eine Arbeit an einer bestimmten Stelle, zum Beispiel ein Piece auf einem abgestellten Waggon. Dazwischen liegen Wachen, Licht, Zäune und offene Flächen. Du beobachtest, planst in der Pause, schleichst, malst unter Zeitdruck und kommst wieder heraus. Am Ende stehen die Fotos deiner Arbeiten.

**Genre-Vorbilder dienen nur als Mechanik-Referenz:** sichtbare Sichtkegel, Licht und Schatten, Lärm, Patrouillen, Pause zum Planen, später eine Crew mit unterschiedlichen Fähigkeiten. Namen, Figuren, Karten, Oberflächen, Musik und Optik dieser Spiele werden nicht nachgebaut. NIGHTSHIFT ist ein eigenständiges Spiel.

## 2. Grundsätze

1. **Keine Gewalt.** Wachen werden umgangen, abgewartet oder später abgelenkt, nie angegriffen oder ausgeschaltet. Wer erwischt wird, scheitert an der Mission.
2. **Abstrakte Spielmechanik, keine Anleitung.** Sicht, Licht, Lärm und Aufmerksamkeit sind Spielregeln. Das Spiel zeigt keine realen Methoden, um Sicherheitstechnik zu umgehen.
3. **Fiktive Orte, keine realen Writer.** Keine echten Betreiber, Logos, Ortsnamen oder Arbeiten realer Writer. Alle Arbeiten im Spiel kommen aus dem Font-Generator (D-018) oder später aus dem eigenen Buchstaben-Generator.
4. **Bewertet wird Spielerfolg, nie Stil.** Punkte für Ziele, Unentdecktsein, Zeit. Keine Stil- oder Qualitätsnoten für Graffiti.
5. **Deutsch, zugänglich.** Deutsche Oberfläche. Pause jederzeit. Sichtkegel nicht nur über Farbe unterscheidbar (Muster und Form). Optional ein langsamerer Spieltakt. Tastatur, Maus und Touch.

## 3. Kernschleife einer Mission

1. **Briefing:** Karte im Überblick, Ziele, bekannte Wachen.
2. **Erkunden und Planen:** Wachen beobachten, Sichtkegel einblenden, in der Pause Wege überlegen.
3. **Schleichen:** von Schatten zu Schatten, Deckung nutzen, Lärm vermeiden.
4. **Malen:** Format wählen, Arbeit aus vier Vorschlägen mit dem Writer-Namen, Malen dauert Echtzeit. Währenddessen ist man verwundbar.
5. **Rückzug:** zum Ausgang, bevor jemand die frische Arbeit entdeckt.
6. **Auswertung:** Ziele, Zeit, ob du entdeckt wurdest, Fotos der Arbeiten.

## 4. Regeln

### 4.1 Writer

| Bewegung | Tempo | Lärm | Sichtbarkeit |
|---|---|---|---|
| Schleichen | langsam | sehr leise | niedrig |
| Gehen | normal | leise | mittel |
| Rennen | schnell | laut | hoch |

- **Sichtbarkeit** ergibt sich aus Licht am Standort, Bewegung und Deckung. Im Schatten und still ist man fast unsichtbar, im Flutlicht und rennend auf große Entfernung zu sehen. Eine Anzeige zeigt den aktuellen Wert.
- **Deckung:** hinter Waggons, Containern und Mauerresten. Deckung unterbricht die Sichtlinie.
- **Verstecken:** an markierten Stellen (zwischen Waggons, in einer Nische) ist man unsichtbar, solange man still bleibt.
- **Farbe:** begrenzter Vorrat an Dosen je Mission.

### 4.2 Wachen

- **Patrouille:** feste Route aus Wegpunkten mit Wartezeiten und Blickrichtungen. Manche Wachen stehen und schwenken eine Lampe.
- **Sichtkegel:** Winkel und Reichweite. Im Licht sehen sie weiter. Der Kegel ist einblendbar und hat zwei Zonen: nah (sofort Verdacht) und fern (Verdacht baut sich langsam auf).
- **Hören:** Lärm hat einen Radius. Eine Wache im Radius dreht sich zur Quelle und geht nachsehen.
- **Zustände:**
  1. *Ruhig:* folgt der Route.
  2. *Misstrauisch:* geht zum letzten Hinweis (Geräusch, kurz gesehene Figur, frische Farbe), sucht kurz, kehrt dann zurück.
  3. *Alarm:* hat den Writer erkannt, folgt ihm. Bleibt der Writer lange genug außer Sicht, sucht die Wache die Umgebung ab und kehrt danach misstrauisch zur Route zurück.
- **Erwischt:** Erreicht eine Wache im Alarm den Writer, ist die Mission gescheitert. Es gibt keine Festnahme-Szene, nur den Bildschirm „Erwischt – Mission gescheitert“ mit Neustart.
- **Frische Arbeiten** im Sichtkegel lösen Misstrauen aus. Ein Piece am belebten Weg ist also ein Risiko für den Rückzug.

### 4.3 Licht

- Flutlichter und Lampen erzeugen Lichtzonen auf der Karte, alles andere ist Schatten.
- Licht ist im ersten Ausschnitt fest. Später: Lampen, die an- und ausgehen, Autoscheinwerfer.

### 4.4 Malen

| Format | Malzeit (Echtzeit) | Dosen | Lärm beim Malen | Wo |
|---|---|---|---|---|
| Tag | 3 s | 1 | sehr leise | jede bemalbare Fläche |
| Throw-up | 10 s | 3 | leise | mittlere und große Flächen |
| Piece | 35 s | 7 | leise, mit hörbarem Dosenklackern | große Flächen (Waggonseite, lange Wand) |

- Malen lässt sich abbrechen und später fortsetzen; der Fortschritt bleibt sichtbar auf der Fläche.
- Während des Malens ist die Sichtbarkeit erhöht.
- Die Werte sind Startwerte für die Abstimmung.

### 4.5 Missionsende

- **Erfolg:** Hauptziel erfüllt und Ausgang erreicht.
- **Gescheitert:** erwischt, oder das Zeitlimit (Morgengrauen) ist abgelaufen, ohne dass der Writer draußen ist.
- **Auswertung:** erfüllte Haupt- und Nebenziele, Zeit, Zahl der Alarme, Fotos aller Arbeiten. Eine Stufe von 1 bis 3 Sternen nach Zielen und Unentdecktsein, nicht nach Aussehen der Arbeit.

## 5. Erster spielbarer Ausschnitt: „Depot Nord“

**Umfang**
- Karte etwa 40 × 30 Felder: drei Reihen abgestellter Waggons, Zaun mit einer Lücke (Eingang und Ausgang), zwei Flutlichtmasten, ein Wachhäuschen mit Lampe, Container und Schuttberge als Deckung.
- **Ein Writer.**
- **Drei Wachen:** zwei auf Patrouille (eine außen am Zaun, eine zwischen den Waggons), eine stationär am Häuschen mit schwenkender Lampe.
- **Hauptziel:** ein Piece auf einer bestimmten Waggonseite, die im Halbschatten liegt.
- **Nebenziele:** zwei Tags an markierten Stellen; ohne einen einzigen Alarm durchkommen.
- **Zeitlimit:** Morgengrauen nach 8 Minuten Echtzeit.

**Steuerung**

| Aktion | Maus / Touch | Tastatur |
|---|---|---|
| Laufen | Klick / Tippen auf Ziel | Pfeiltasten oder WASD |
| Rennen | Doppelklick / Doppeltippen | Umschalt halten |
| Schleichen an/aus | Schaltfläche | C |
| Malen | Fläche anklicken, wenn nah | E |
| Pause | Schaltfläche | Leertaste |
| Sichtkegel einblenden | Schaltfläche, oder Wache antippen | V |
| Kamera | ziehen / zwei Finger | Z und X für Drehen in 90°-Schritten; + und − für Zoom |

In der Pause kann man Wachen antippen, um ihre Route zu sehen.

**Abnahme**
- Mission von Anfang bis Ende spielbar: Erfolg, Erwischt und Zeit abgelaufen funktionieren.
- Wachen folgen ihren Routen, reagieren auf Sicht, Licht und Lärm, durchlaufen die drei Zustände und kehren zurück.
- Malen mit Font-Generator-Arbeiten auf Waggons und Wänden; Fortschritt bleibt bei Abbruch.
- Pause, Sichtkegel und Auswertung mit Fotos.
- Desktop und Tablet flüssig spielbar; Handy spielbar mit Touch, wenn auch enger.
- Tests für die Spiellogik (siehe 6) und ein automatischer Durchlauf im Browser.

## 6. Technik

- **Darstellung:** Three.js (im Projekt), isometrische orthografische Kamera in vier Drehungen. Einfache Low-Poly-Formen und prozedurale Texturen, keine fremden Grafiken.
- **Spiellogik getrennt von der Darstellung** in `src/game/stealth/`:
  - Raster-Karte mit Feldtypen (frei, blockiert, Deckung, Versteck, bemalbar), Lichtwerte je Feld.
  - Wegfindung (A*) für Writer und Wachen.
  - Sichtprüfung auf dem Raster (Sichtlinie, Kegel, Licht, Deckung).
  - Wachen als Zustandsautomat.
  - Fester Simulationstakt (z. B. 20 Schritte pro Sekunde), deterministisch mit Startwert. Dadurch lässt sich jede Situation im Test nachstellen.
- **Missionen als Daten:** `nightshift.mission.v1` (Karte, Licht, Wachen mit Routen, Ziele, Zeitlimit), damit weitere Missionen ohne Code-Änderung entstehen.
- **Schnellspeichern:** der Zustand ist serialisierbar; Speichern im Browser.
- **Übernommen:** Font-Generator, die Fotoübersicht und die Wandtexturen aus Prototyp 0.1.

## 7. Nicht im ersten Ausschnitt

Crew und Wechsel zwischen Writern, Ablenkung (z. B. etwas werfen), Klettern auf Dächer, Kameras, Hunde, Lampen schalten, Kampagne und Ruf, Freischaltungen, Musik und Sprachausgabe, Gegner-Fahrzeuge.

## 8. Weg nach dem Ausschnitt

| Stufe | Inhalt |
|---|---|
| M1 | „Depot Nord“ wie oben |
| M2 | zweiter Writer mit eigener Fähigkeit (z. B. Schmiere: sieht weiter, warnt), Ablenkung, Kameras, Wechsel zwischen Figuren |
| M3 | drei Missionen an verschiedenen Orten, Ruf und Freischaltungen (Farben, Fonts, Ausrüstung) |
| M4 | Kampagne, Blackbook-Vorbereitung (Entwürfe im Generator beschleunigen das Malen), Schwierigkeitsgrade |

## 9. Offene Fragen an den Owner

1. **Erwischt = sofort vorbei**, oder soll es eine Flucht geben, bei der man im Alarm noch zum Ausgang entkommen kann (mit Abzug)? Vorschlag: Flucht möglich, erwischt erst bei Berührung.
2. **Zeitlimit** im ersten Ausschnitt: 8 Minuten passend?
3. **Spielname** und Ton: bleibt es bei „NIGHTSHIFT“?
4. Soll der eigene Buchstaben-Generator später die Font-Arbeiten im Spiel ersetzen oder ergänzen?
