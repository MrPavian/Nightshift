// Font catalogue for the font generator. Every font is stored unmodified under assets/fonts/graffiti/
// with its licence text; sha256 pins the exact file. Only fonts whose licence allows commercial use and
// bundling with software (games included) belong here. No fonts named after or modelled on real writers.

const OFL = 'SIL Open Font License 1.1';
const APACHE = 'Apache License 2.0';
const GF = 'https://github.com/google/fonts';

export const FONT_DIR = 'assets/fonts/graffiti/';

export const FONTS = [
  { id: 'sedgwick-ave', name: 'Sedgwick Ave', file: 'SedgwickAve-Regular.ttf', licenseFile: 'SedgwickAve-Regular.OFL.txt', designer: 'Pedro Vergani, Kevin Burke', license: OFL, source: `${GF}/tree/main/ofl/sedgwickave`, sha256: '9c3633e56a8a104e0d10debb70907b66bb3cf32b03137fae7d5392712b253efa', caseSensitive: true, character: 'Handschrift, schnell und schräg' },
  { id: 'permanent-marker', name: 'Permanent Marker', file: 'PermanentMarker-Regular.ttf', licenseFile: 'PermanentMarker-Regular.LICENSE.txt', designer: 'Font Diner', license: APACHE, source: `${GF}/tree/main/apache/permanentmarker`, sha256: '28f82c8a7943cb8e9d599f8554da1d4fc75dbcf69b9885ad6c0611d20c6946c5', caseSensitive: false, character: 'Marker-Handschrift, nur Großbuchstaben' },
  { id: 'sedgwick-ave-display', name: 'Sedgwick Ave Display', file: 'SedgwickAveDisplay-Regular.ttf', licenseFile: 'SedgwickAveDisplay-Regular.OFL.txt', designer: 'Pedro Vergani, Kevin Burke', license: OFL, source: `${GF}/tree/main/ofl/sedgwickavedisplay`, sha256: '3b9c295a146bafb93c8a12c1dde38a2fe47512777daf1458825e291752469a38', caseSensitive: true, character: 'kräftige Graffiti-Buchstaben, Kleinbuchstaben als Kapitälchen' },
  { id: 'rubik-bubbles', name: 'Rubik Bubbles', file: 'RubikBubbles-Regular.ttf', licenseFile: 'RubikBubbles-Regular.OFL.txt', designer: 'NaN, Luke Prowse', license: OFL, source: `${GF}/tree/main/ofl/rubikbubbles`, sha256: '2171521dab2b1b3675bbb7aecd34b1c169167c360e3647dadb4939910490c974', caseSensitive: true, character: 'runde, aufgeblasene Formen' },
  { id: 'bungee', name: 'Bungee', file: 'Bungee-Regular.ttf', licenseFile: 'Bungee-Regular.OFL.txt', designer: 'David Jonathan Ross', license: OFL, source: `${GF}/tree/main/ofl/bungee`, sha256: 'c4f5361ce120af3e6b9156d0bf379fa19cda2ea0cd18ac01fd99596c6bf66e3f', caseSensitive: false, character: 'Block-Buchstaben, nur Großbuchstaben' },
];

export const fontById = (id) => FONTS.find((f) => f.id === id) ?? null;
