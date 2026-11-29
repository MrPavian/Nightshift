# Font-Generator 01 — Plan

**Stand:** 29. November 2026 · **Zuständig:** Claude (Code) · **Status:** Owner-Auftrag, erste Version in Arbeit

## Warum

Der eigene Buchstaben-Generator (C02–C05) braucht noch lange, bis er überzeugende Graffiti erzeugt. Für das Spiel braucht NIGHTSHIFT aber jetzt schon Pieces, Throw-ups, Tags und Bombings. Owner-Entscheidung vom 29.11.2026: Vorerst erzeugt ein **Font-Generator** diese Arbeiten aus lizenzierten Graffiti-Fonts. Er läuft **neben** dem eigenen Generator und ersetzt ihn nicht. C04 und die folgenden Pakete bleiben im Plan.

Anstoß war die Sammlung von Full Time Artists (fulltimeartists.com/graffiti_fonts). Dort sind die Fonts nach Kauf „royalty free“ kommerziell nutzbar. Ob das die Auslieferung in einem Spiel abdeckt, muss vor dem Kauf in der Lizenz geprüft werden. Deshalb startet der Generator mit freien Fonts mit klarer Lizenz.

## Fonts

**Stand 29.11.2026:** 23 Fonts (8 für Tags, 10 für Throw-ups, 11 für Pieces; manche für mehrere Formate). Die vollständige Liste mit Gestaltung, Lizenz und Formaten steht in `assets/fonts/graffiti/README.md` und `src/fontgen/fonts.js`. „Neue Vorschläge“ geht reihum durch alle Fonts eines Formats.

### Fonts der ersten Version

| Font | Gestaltung | Lizenz | Gedacht für |
|---|---|---|---|
| Sedgwick Ave | Pedro Vergani, Kevin Burke | SIL Open Font License 1.1 | Tag |
| Permanent Marker | Font Diner | Apache License 2.0 | Tag |
| Rubik Bubbles | NaN, Luke Prowse | SIL Open Font License 1.1 | Throw-up, Piece |
| Sedgwick Ave Display | Pedro Vergani, Kevin Burke | SIL Open Font License 1.1 | Throw-up, Piece |
| Bungee | David Jonathan Ross | SIL Open Font License 1.1 | Piece |

Quelle: Google-Fonts-Repository (github.com/google/fonts). Die Dateien liegen **unverändert** unter `assets/fonts/graffiti/`, mit Lizenztext und SHA-256.

**Lizenzregeln, die der Code einhält:**
- Die Font-Dateien werden nicht umgewandelt oder verändert. Nach der OFL wäre schon eine Formatumwandlung eine „Modified Version“. Der Generator liest die TTF-Datei direkt.
- Die erzeugten Grafiken (SVG, PNG) sind eigene Arbeiten und fallen nicht unter die Font-Lizenz. Jeder Export nennt trotzdem Font, Gestaltung und Lizenz.
- Weitere Fonts, auch gekaufte, kommen nur mit geprüfter Lizenz dazu, die Spiel und Export abdeckt. Fonts, die den Namen oder die Handschrift eines realen Writers tragen, werden nicht aufgenommen (CLAUDE.md §3).

## Die vier Formate

Die Formate sind Arbeiten im Spiel, keine Stilstufen. Es gibt keine Reihenfolge Tag → Throw-up → Piece (CLAUDE.md §3).

| Format | Im Generator | Typische Darstellung |
|---|---|---|
| **Tag** | ein Name, einfarbig, schnell lesbar | Handschrift-Font, Neigung, leichter Rhythmus, optional Unterstrich |
| **Throw-up** | wenige Farben, geschlossene Kontur | Füllung plus Außenkontur, Buchstaben überlappen zu einer Silhouette. Ein Throw-up muss nicht rund und nicht zweifarbig sein; Bubble ist nur der Startwert. |
| **Piece** | aufwendig, mehrfarbig | Verlauf in der Füllung, Kontur, 3D-Block, Lichtkante, Hintergrundform |
| **Bombing** | eine Praxis, kein Buchstabenstil | eine Wandfläche mit mehreren schnellen Arbeiten desselben Namens: Throw-ups und Tags in verschiedener Größe und Lage |

## Ablauf im Generator

1. Wort eingeben (A–Z, a–z, 0–9, Leerzeichen; höchstens 12 Zeichen). Nicht unterstützte Zeichen werden gemeldet, nicht still entfernt.
2. Format wählen. Optional Font und Farbpalette.
3. Vier Vorschläge, deterministisch je Startwert. „Neue Vorschläge“ ändert den Startwert. Die Vorschläge unterscheiden sich sichtbar in Font, Farben, Neigung, Rhythmus und Abstand.
4. Export: SVG, PNG und Spiel-JSON (`nightshift.game-artwork.v1`) mit Format, Wort, Font samt Lizenz, Parametern und SVG.

## Technik

- `src/fontgen/ttf.js`: eigener, kleiner TrueType-Leser (cmap, glyf, loca, hmtx, head, hhea). Keine neue Abhängigkeit.
- `src/fontgen/fonts.js`: Katalog mit Lizenzangaben.
- `src/fontgen/generate.js`: Satz und Darstellung je Format, Vorschläge, Export. Rein, ohne DOM; läuft in Node und im Browser.
- `generator/`: Seite „Font-Generator“, deutsche Oberfläche, Archiv-Designsystem.
- Tests: Leser gegen bekannte Werte, Lizenz- und Hash-Prüfung, Formate, Determinismus, Export; Browser-Check im CI.

## Grenzen der ersten Version

- Kein Kerning, keine Ligaturen (GPOS/GSUB werden nicht gelesen).
- Die Formate sind Darstellungen eines Fonts, keine eigenen Buchstabenkonstruktionen. Wildstyle-Verschränkungen gibt es nicht.
- Die Optik ist nicht vom Owner abgenommen.
- Noch keine Anbindung an eine Spiel-Engine; der Spiel-Export ist ein Austauschformat.
