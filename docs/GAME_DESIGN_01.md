# NIGHTSHIFT – Spieldesign 01: Echtzeit-Taktik im Graffiti-Genre

**Stand:** 29. November 2026 · **Zuständig:** Claude (Entwurf), Owner (Freigabe) · **Status:** v0.2, vom Owner freigegeben am 29.11.2026 (D-020); erster Ausschnitt „Depot Nord“ (M1) umgesetzt unter `/mission/`
**Owner-Vorgaben vom 29.11.2026:** Spielgefühl wie ein Schleich- und Echtzeit-Taktikspiel (Genre-Vorbilder: Splinter Cell, Commandos, Company of Heroes) im Graffiti-Universum. Echtzeit mit Pause. Erster spielbarer Ausschnitt mit **einem** Writer. Setting der ersten Karte: **fiktives Zugdepot**. Name bleibt **NIGHTSHIFT**. Missionen in Phasen und Bereiche gegliedert; Flucht als eigene Sequenz.

Dieses Dokument ersetzt die Spielidee aus `GAME_PROTOTYPE_PLAN_01.md` (eine Nacht verwalten). Der Prototyp 0.1 unter `/spiel/` bleibt als Vorstufe online, bis der neue Ausschnitt ihn ablöst.

---

## 1. Worum es geht

Du steuerst einen Writer direkt durch eine isometrische Karte bei Nacht. Ziel ist eine Arbeit an einer bestimmten Stelle, zum Beispiel ein Piece auf einem abgestellten Waggon. Dazwischen liegen Wachen, Licht, Zäune und offene Flächen. Du beobachtest, planst in der Pause, schleichst, malst unter Zeitdruck und kommst wieder heraus. Am Ende stehen die Fotos deiner Arbeiten.

**Genre-Vorbilder dienen nur als Mechanik-Referenz:** sichtbare Sichtkegel, Licht und Schatten, Lärm, Patrouillen, Pause zum Planen, später eine Crew mit unterschiedlichen Fähigkeiten. Namen, Figuren, Karten, Oberflächen, Musik und Optik dieser Spiele werden nicht nachgebaut. NIGHTSHIFT ist ein eigenständiges Spiel.

## 2. Grundsätze

1. **Keine Gewalt.** Wachen werden umgangen, abgewartet oder später abgelenkt, nie angegriffen oder ausgeschaltet. Wer erwischt wird, scheitert an der Mission.
2. **Abstrakte Spielmechanik, keine Anleitung.** Sicht, Licht, Lärm und Aufmerksamkeit sind Spielregeln. Das Spiel zeigt keine realen Methoden, um in Bahnanlagen, Gebäude oder Gelände zu gelangen oder Sicherheitstechnik zu umgehen. Ausrüstung ist fiktiv und hat nur eine Spielfunktion (4.6). Zugangswege, Schlüssel und Sicherheitstechnik realer Anlagen werden nicht recherchiert und nicht nachgebildet.
6. **Bahn bleibt gefährlich.** Fahrende Züge, Stromschienen und Oberleitungen sind im Spiel tödliche Gefahrenzonen. Wer sie betritt, scheitert sofort. Das Spiel belohnt nie, über befahrene Gleise zu laufen; auch die Flucht-Sequenz führt nicht darüber.
3. **Fiktive Orte, keine realen Writer.** Keine echten Betreiber, Logos, Ortsnamen oder Arbeiten realer Writer. Alle Arbeiten im Spiel kommen aus dem Font-Generator (D-018) oder später aus dem eigenen Buchstaben-Generator.
4. **Bewertet wird Spielerfolg, nie Stil.** Punkte für Ziele, Unentdecktsein, Zeit. Keine Stil- oder Qualitätsnoten für Graffiti.
5. **Deutsch, zugänglich.** Deutsche Oberfläche. Pause jederzeit. Sichtkegel nicht nur über Farbe unterscheidbar (Muster und Form). Optional ein langsamerer Spieltakt. Tastatur, Maus und Touch.

## 3. Missionsphasen

Jede Mission läuft in Phasen ab, und die Karte ist in **Bereiche** gegliedert (zum Beispiel Außengelände, Zugang, Abstellgleise, Halle). Die Phasen gehen fließend ineinander über; das Spiel zeigt an, in welcher man ist.

1. **Planung** (vor dem Start, ohne Zeitdruck): Ziele lesen, Karte und bekannte Bereiche ansehen, den Entwurf im **Blackbook** vorbereiten (Arbeit mit dem Writer-Namen im Generator wählen; ein vorbereiteter Entwurf malt sich schneller), Ausrüstung in den begrenzten Rucksack packen.
2. **Gelände erkunden und betreten:** vom Außenbereich aus beobachten, einen der Zugänge wählen. Jeder Zugang hat Vor- und Nachteile (weit und dunkel, nah und beleuchtet, braucht ein Ausrüstungsteil).
3. **Abchecken:** im Gelände die Lage klären, Wachenmuster lernen, den Malplatz auswählen. Erst wenn der Bereich „ruhig“ ist, lohnt sich das Malen.
4. **Malen:** Format und Entwurf, Malen dauert Echtzeit, währenddessen ist man verwundbar.
5. **Rückzug oder Flucht:** unentdeckt zum Ausgang, oder bei Alarm in die Flucht-Sequenz (4.7).
6. **Auswertung:** Ziele, Zeit, Alarme, Fotos der Arbeiten.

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
- **Taschenlampe** (Owner, 29.11.2026): Jede Wache trägt eine Lampe mit schmalem Strahl (etwa 25°) und größerer Reichweite (etwa 10 m). Was der Strahl trifft, ist voll ausgeleuchtet, auch im Dunkeln; im Strahl steigt der Verdacht deutlich schneller, frische Farbe im Strahl fällt sofort auf. Beim Patrouillieren schwenkt der Strahl leicht, beim Suchen weiter. Der Strahl ist im Sichtkegel als hellerer Streifen eingezeichnet, und das Licht in der Szene zeigt genau dorthin.
- **Geräusch sichtbar:** Ringe um den Writer zeigen, wie weit Schritte und Malen zu hören sind.
- **Sprechblasen** beim Wechsel der Zustände („Hallo?“, „Da ist jemand!“, „Wohl eine Katze.“).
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

### 4.5 Zeit

- Eine **Spieluhr** zeigt die Nachtzeit; sie läuft schneller als echte Zeit. Das Morgengrauen ist das Zeitlimit.
- Startwert: eine Mission dauert 12 bis 20 Minuten echte Spielzeit. Das genaue Verhältnis und die Malzeiten werden nach der Recherche (Abschnitt 10) und nach Spieltests eingestellt. Die frühere Vorgabe „8 Minuten“ ist damit ersetzt.

### 4.6 Ausrüstung (fiktiv)

Ausrüstung kommt in der Planung in einen Rucksack mit begrenztem Platz. Jedes Teil hat eine reine Spielfunktion und bildet kein echtes Werkzeug nach.

| Teil | Spielfunktion | Nachteil |
|---|---|---|
| Farbdosen | Malen; Menge begrenzt | Gewicht: mehr Dosen, langsamer beim Rennen |
| Torschlüssel | öffnet ein im Level markiertes Tor; wird im Level gefunden oder in einer früheren Mission verdient | nur für dieses eine Tor |
| Leiter | macht eine markierte Mauer überwindbar | sperrig: kein Rennen, solange man sie trägt; bleibt als Spur zurück |
| Blackbook-Entwurf | vorbereitete Arbeit malt sich schneller | muss vor der Mission gewählt werden |

### 4.7 Flucht-Sequenz

Wird der Writer im Alarm von einer Wache verfolgt, kann er fliehen. Dann wechselt das Spiel in eine kurze **Flucht-Sequenz**:

- Kamera hinter dem Writer, er läuft automatisch vorwärts durch einen festen Fluchtweg aus der Karte (über das Brachgelände, durch eine Gasse, nie über befahrene Gleise).
- Der Spieler weicht aus: Spur wechseln (links, Mitte, rechts), springen (niedriger Zaun, Kabelkanal), ducken (Rohr, Absperrung).
- **Ausdauer** sinkt beim Laufen und bei Fehlern; **Abstand** zum Verfolger zeigt eine Leiste. Ein Fehler kostet Abstand, keine Leben.
- Kein Einsammeln, keine Power-ups, keine Punkte-Münzen: realistischer und eigenständig. Das Genre „Endless Runner“ ist nur Mechanik-Vorbild; nichts wird von bestehenden Spielen übernommen.
- **Entkommen:** Ende des Fluchtwegs erreicht. Die Mission zählt mit Abzug (höchstens 1 Stern), die gemalten Arbeiten bleiben.
- **Eingeholt:** Mission gescheitert.

### 4.8 Schwierigkeitsgrade

Der Spieler wählt den Grad vor jeder Mission. Hauptunterschied ist der **Zeitdruck**; dazu kommen Wachen, Farbe und Fehlertoleranz. Die Karte und die Ziele bleiben gleich, damit eine Mission auf mehreren Graden wiederholt werden kann.

| | Entspannt | Normal | Hart | Wholecar (freischaltbar) |
|---|---|---|---|---|
| **Spieluhr** (Nacht in echter Spielzeit) | ohne Morgengrauen | ca. 15 Min. | ca. 10 Min. | ca. 7 Min. |
| **Malzeit** | 0,75 × | 1 × | 1,25 × | 1,5 × |
| **Wachen: Sichtweite** | 0,8 × | 1 × | 1,2 × | 1,3 × |
| **Wachen: Verdacht baut sich auf** | langsam | normal | schnell | sehr schnell |
| **Wachen: Suche nach Alarm** | kurz | normal | lang | lang, und eine zusätzliche Wache |
| **Dosen** | reichlich | knapp | sehr knapp | genau abgezählt |
| **Flucht-Sequenz: Abstand zum Verfolger** | groß | mittel | klein | klein, mehr Hindernisse |
| **Speichern** | jederzeit | an Speicherpunkten | an Speicherpunkten | nicht |
| **Pause und Sichtkegel** | ja | ja | ja | ja |

- **Entspannt** ist zum Kennenlernen und für alle, die nur malen wollen: ohne Morgengrauen als Zeitlimit.
- **Wholecar** wird nach einer Mission auf „Hart“ freigeschaltet. Der Name ist nur ein Spielbegriff für die höchste Stufe, keine Bewertung realer Arbeiten.
- Pause und Sichtkegel gibt es auf allen Graden (Zugänglichkeit, Grundsatz 5).
- Alle Werte sind Startwerte und werden nach Recherche und Spieltest eingestellt. Technisch ist jeder Grad ein Satz Faktoren in den Missionsdaten.
- Die Auswertung zeigt den Grad neben den Sternen; Sterne werden je Grad getrennt gezählt.

### 4.9 Missionsende

- **Erfolg:** Hauptziel erfüllt und Ausgang erreicht (oder entkommen, mit Abzug).
- **Gescheitert:** in der Flucht eingeholt, eine tödliche Gefahrenzone betreten, oder das Morgengrauen ist da, ohne dass der Writer draußen ist.
- **Auswertung:** erfüllte Haupt- und Nebenziele, Zeit, Zahl der Alarme, Fotos aller Arbeiten. Eine Stufe von 1 bis 3 Sternen nach Zielen und Unentdecktsein, nicht nach Aussehen der Arbeit.

## 5. Erster spielbarer Ausschnitt: „Depot Nord“

**Umfang**
- Karte etwa 48 × 32 Felder in vier Bereichen:
  - **A – Außengelände:** Straße und Brache mit einem erhöhten Beobachtungspunkt; hier beginnt die Mission.
  - **B – Zugang:** zwei Wege ins Depot: eine weit entfernte, dunkle Zaunlücke oder ein nahes, beleuchtetes Tor, für das ein Torschlüssel im Außengelände versteckt ist.
  - **C – Abstellgleise:** drei Reihen abgestellter Waggons, zwei Flutlichtmasten, Container und Schuttberge als Deckung. Ein Gleis am Rand ist befahren und tödlich (Grundsatz 6).
  - **D – Werkstatt:** Halle mit Wachhäuschen und Lampe; Nebenziel.
- **Ein Writer.**
- **Drei Wachen:** zwei auf Patrouille (eine außen am Zaun, eine zwischen den Waggons), eine stationär am Häuschen mit schwenkender Lampe.
- **Hauptziel:** ein Piece auf einer bestimmten Waggonseite, die im Halbschatten liegt.
- **Nebenziele:** zwei Tags an markierten Stellen; ohne einen einzigen Alarm durchkommen.
- **Schwierigkeitsgrade:** Entspannt, Normal und Hart spielbar; Wholecar ab Version M2.
- **Zeitlimit:** Spieluhr von 01:00 bis 04:30 Uhr; das Verhältnis zur echten Zeit wird nach Recherche und Spieltest eingestellt (Startwert: etwa 15 Minuten echte Spielzeit).
- **Planung vor dem Start:** Blackbook-Entwurf und Rucksack.
- **Flucht-Sequenz:** ein Fluchtweg über die Brache.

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
- Beide Zugänge funktionieren; der Torschlüssel liegt im Außengelände.
- Flucht-Sequenz spielbar: Entkommen und Eingeholt.
- Desktop und Tablet flüssig spielbar; Handy spielbar mit Touch, wenn auch enger.
- Tests für die Spiellogik (siehe 6) und ein automatischer Durchlauf im Browser.

## 6. Technik

- **Grafikstil: Voxel, fein und detailliert** (Owner, 29.11.2026). Die Welt besteht aus kleinen Würfeln: Startwert 10 cm Kantenlänge für Gebäude, Waggons, Zäune und Figuren, feiner (5 cm) für kleine Dinge wie Dosen, Lampen und Schilder. Waggons, Container und Gebäude bekommen Details wie Türen, Fenster, Nieten, Rost, Kabel, Schotter und Schwellen. Alle Modelle werden im Projekt selbst aus Daten oder prozedural erzeugt, keine fremden Modelle.
- **Stimmung: düster und realistisch, mit guten Lichteffekten** (Owner, 29.11.2026). Gedeckte, schmutzige Farben (Rost, Beton, Schotter, verblichener Lack), kaltes Mondlicht als Grundlicht, warmes orangefarbenes Flutlicht (Natriumdampf-Ton) mit harten Schatten von Waggons und Zäunen, leichter Dunst, in dem die Lichtkegel sichtbar werden, Lichthöfe um Lampen (Bloom), nasse Stellen, die Licht spiegeln. Die Taschenlampe der Wache wirft einen echten Lichtkegel. Licht in der Darstellung und Licht in der Spielregel (4.3) stimmen überein: Was hell aussieht, ist auch hell für die Wachen.
- **Graffiti auf Voxel-Flächen:** Die Arbeiten aus dem Font-Generator liegen als hochaufgelöste Textur auf der Voxel-Fläche (wie ein Abziehbild), damit Buchstaben scharf bleiben. Die Voxel-Struktur der Fläche (Fugen, Sicken, Nieten) bleibt darunter sichtbar.
- **Darstellung:** Three.js (im Projekt), isometrische orthografische Kamera in vier Drehungen. Viele Voxel werden zu wenigen Netzen zusammengefasst (nur sichtbare Außenflächen, gleiche Farben zu größeren Flächen verschmolzen), damit es auch auf Tablets flüssig läuft. Licht und Schatten der Flutlichter sind echte Szenenlichter.
- **Spiellogik getrennt von der Darstellung** in `src/game/stealth/`:
  - Raster-Karte mit Feldtypen (frei, blockiert, Deckung, Versteck, bemalbar), Lichtwerte je Feld.
  - Wegfindung (A*) für Writer und Wachen.
  - Sichtprüfung auf dem Raster (Sichtlinie, Kegel, Licht, Deckung).
  - Wachen als Zustandsautomat.
  - Fester Simulationstakt (z. B. 20 Schritte pro Sekunde), deterministisch mit Startwert. Dadurch lässt sich jede Situation im Test nachstellen.
- **Missionen als Daten:** `nightshift.mission.v1` (Karte, Licht, Wachen mit Routen, Ziele, Zeitlimit), damit weitere Missionen ohne Code-Änderung entstehen.
- **Schnellspeichern:** der Zustand ist serialisierbar; Speichern im Browser.
- **Übernommen:** Font-Generator, die Fotoübersicht und die Wandtexturen aus Prototyp 0.1.
- **Blackbook:** In der Planung wählt man den Entwurf. Vorerst liefert ihn der Font-Generator (Owner-Entscheidung: Fonts sind gesetzt). Sobald der eigene Buchstaben-Generator so weit ist, wird er das Blackbook und ersetzt die Fonts.
- **Flucht-Sequenz** als eigene Szene mit Kamera hinter der Figur; Hindernisse kommen aus Missionsdaten, ebenfalls deterministisch.

## 7. Nicht im ersten Ausschnitt

Crew und Wechsel zwischen Writern, Ablenkung (z. B. etwas werfen), Klettern auf Dächer, Kameras, Hunde, Lampen schalten, Kampagne und Ruf, Freischaltungen, Musik und Sprachausgabe, Gegner-Fahrzeuge.

## 8. Weg nach dem Ausschnitt

| Stufe | Inhalt |
|---|---|
| M1 | „Depot Nord“ wie oben – umgesetzt (Version 0.1), Grafik-Durchgang 1 (Figuren, Waggons, Licht, Gelände, Flucht-Umgebung); Grad „Wholecar“ folgt mit M2 |
| M2 | Grad „Wholecar“, zweiter Writer mit eigener Fähigkeit (z. B. Schmiere: sieht weiter, warnt), Ablenkung, Kameras, Wechsel zwischen Figuren |
| M3 | drei Missionen an verschiedenen Orten, Ruf und Freischaltungen (Farben, Fonts, Ausrüstung) |
| M4 | Kampagne, eigener Buchstaben-Generator als Blackbook |

## 9. Owner-Entscheidungen vom 29.11.2026

1. **Flucht** als eigene Sequenz im Stil eines Endless Runners, realistischer gestaltet (4.7).
2. **Zeit:** 8 Minuten sind zu knapp; die Werte richten sich nach Recherche und Spieltest. Levels sind in Bereiche und Phasen gegliedert: Planung, Gelände erkunden und betreten, abchecken, malen, Flucht (Abschnitt 3). Ausrüstung wie Schlüssel gibt es als fiktive Spielgegenstände (4.6).
3. **Name:** NIGHTSHIFT bleibt.
4. **Generator:** soll später das Blackbook in der Planung sein und die Fonts ersetzen; vorerst sind die Fonts gesetzt.

**Grenze (Claude, 29.11.):** Reale Zugangswege zu Yards, U-Bahnhöfen und Abstellanlagen sowie Schlüssel und Werkzeuge für Bahnen, Tore und Türen werden nicht recherchiert und nicht nachgebildet (Grundsätze 2 und 6).

5. **Schwierigkeitsgrade** mit unterschiedlichem Zeitdruck (4.8).

**Noch offen:** genaue Zeitwerte je Grad; ob die Flucht-Sequenz auch bei Entdeckung ohne Verfolgung angeboten wird.

## 10. Recherche fürs Spiel (Claude, ergänzt durch ChatGPT)

Ziel: das Spiel glaubwürdig in Zeitgefühl, Atmosphäre und Sprache machen, ohne Anleitung zu werden. Quellen: veröffentlichte Interviews, Bücher, Dokumentarfilme, Museums- und Archivtexte; Belegstärke wie im Archiv angeben.

**Erwünscht**
1. **Zeit und Zeitdruck:** Wie lange dauerten Tags, Throw-ups, Panels und Wholecars laut Writer-Aussagen in veröffentlichten Quellen? Wie wird Zeitdruck beschrieben? Unterschiede nach Ort und Jahrzehnt, mit Quelle und Unsicherheit.
2. **Atmosphäre:** wie Yards und Abstellanlagen nachts beschrieben werden – Licht, Geräusche, Wetter, Gerüche, Stimmung; Fotos nur verlinkt.
3. **Ablauf aus Sicht der Szene:** wie Planung, Crew, Dokumentation (Fotos am Morgen) und das Gefühl danach geschildert werden – kulturell, nicht technisch.
4. **Begriffe:** Yard, Lay-up, Panel, Wholecar, Window-down und ähnliche, mit regionalen Unterschieden (New York, Ruhrgebiet, weitere).

**Ausdrücklich ausgeschlossen**
- Zugangswege, Schwachstellen oder Abläufe zum Betreten realer Bahnanlagen, Depots, U-Bahnhöfe oder Gebäude.
- Schlüssel, Werkzeuge oder Methoden für Tore, Türen, Züge oder Sicherheitstechnik.
- Dienstpläne, Wachzeiten oder Sicherheitsabläufe realer Betreiber.

**Zuständigkeit (Owner, 29.11.2026):** Die Recherche für das Spiel gehört zu Claudes Aufgaben; ChatGPT kann sie ergänzen. Für Archiv und Academy bleibt es bei der bisherigen Aufteilung.

Ergebnis als Rechercheentwurf unter `research/` mit Quellen und Belegstärke; ins Spiel gehen daraus nur Spielwerte, Atmosphäre und Begriffe.
