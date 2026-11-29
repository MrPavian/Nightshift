// Mission „Depot Nord“ – first playable slice (docs/GAME_DESIGN_01.md §5). Fictional place.
// Coordinates in grid cells (1 cell ≈ 1 m). y grows towards the street (south), x towards the workshop (east).
export const DEPOT_NORD = {
  schema: 'nightshift.mission.v1',
  id: 'depot-nord',
  title: 'Depot Nord',
  briefing: 'Ein abgestelltes Depot am Stadtrand. Auf dem hinteren Gleis steht ein Waggon im Halbschatten – dort soll dein Piece hin. Drei Wachen, zwei Flutlichter. Das Gleis ganz im Norden ist befahren: Finger weg.',
  size: { w: 48, h: 32 },
  ambient: 0.12,
  clock: { start: 60, end: 270 }, // 01:00 – 04:30 (minutes after midnight)
  areas: [
    { id: 'A', label: 'Außengelände', x: 0, y: 25, w: 48, h: 7 },
    { id: 'B', label: 'Zugang', x: 0, y: 22, w: 48, h: 3 },
    { id: 'C', label: 'Abstellgleise', x: 0, y: 0, w: 39, h: 22 },
    { id: 'D', label: 'Werkstatt', x: 39, y: 0, w: 9, h: 22 },
  ],
  rects: [
    { type: 'wand', x: 0, y: 0, w: 48, h: 1 },          // northern boundary
    { type: 'gefahr', x: 0, y: 1, w: 48, h: 2 },        // live track – deadly
    { type: 'schotter', x: 0, y: 5, w: 39, h: 5 },
    { type: 'schotter', x: 0, y: 11, w: 39, h: 4 },
    { type: 'schotter', x: 0, y: 16, w: 39, h: 4 },
    // three rows of parked wagons, with gaps to slip through
    { type: 'waggon', x: 4, y: 7, w: 9, h: 2 }, { type: 'waggon', x: 15, y: 7, w: 9, h: 2 }, { type: 'waggon', x: 26, y: 7, w: 9, h: 2 },
    { type: 'waggon', x: 4, y: 12, w: 9, h: 2 }, { type: 'waggon', x: 15, y: 12, w: 9, h: 2 }, { type: 'waggon', x: 26, y: 12, w: 9, h: 2 },
    { type: 'waggon', x: 4, y: 17, w: 9, h: 2 }, { type: 'waggon', x: 15, y: 17, w: 9, h: 2 }, { type: 'waggon', x: 26, y: 17, w: 9, h: 2 },
    { type: 'wand', x: 40, y: 6, w: 7, h: 10 },         // workshop hall
    { type: 'wand', x: 12, y: 20, w: 2, h: 2 },         // guard hut
    { type: 'container', x: 36, y: 19, w: 2, h: 2 },
    // fence with three ways in: far dark gap (east), lit gate (west, key), low wall (middle, ladder)
    { type: 'zaun', x: 0, y: 24, w: 48, h: 1 },
    { type: 'tor', x: 9, y: 24, w: 2, h: 1 },
    { type: 'mauer', x: 27, y: 24, w: 2, h: 1 },
    { type: 'frei', x: 45, y: 24, w: 2, h: 1 },
    // outside: wasteland, containers, street
    { type: 'container', x: 28, y: 26, w: 4, h: 2 },
    { type: 'container', x: 16, y: 27, w: 2, h: 2 },
    { type: 'ausgang', x: 0, y: 29, w: 2, h: 3 },
  ],
  cells: [
    { x: 20, y: 26, type: 'versteck' }, { x: 14, y: 10, type: 'versteck' }, { x: 25, y: 15, type: 'versteck' }, { x: 38, y: 22, type: 'versteck' },
    { x: 34, y: 19, type: 'versteck' }, // dark corner at the end of the main wagon: wait here while the fence guard passes
  ],
  lights: [
    { id: 'flut-west', x: 19.5, y: 10.5, radius: 9, intensity: 0.9, kind: 'flutlicht' },
    { id: 'flut-ost', x: 31.5, y: 15.5, radius: 8, intensity: 0.9, kind: 'flutlicht' },
    { id: 'tor', x: 10, y: 23, radius: 4.5, intensity: 0.85, kind: 'lampe' },
    { id: 'werkstatt', x: 39.5, y: 17.5, radius: 5, intensity: 0.7, kind: 'lampe' },
  ],
  start: { x: 3.5, y: 30.5 },
  items: [{ id: 'schluessel', label: 'Torschlüssel', x: 32.5, y: 26.5, hint: 'hinter den Containern auf der Brache' }],
  spots: [
    { id: 'p1', label: 'Waggon auf Gleis 3', x: 30, y: 19, face: { x: 30, y: 18 }, size: 'gross', objective: 'haupt' },
    { id: 't1', label: 'Waggon auf Gleis 1', x: 8, y: 9, face: { x: 8, y: 8 }, size: 'mittel', objective: 'neben' },
    { id: 't2', label: 'Werkstattwand', x: 39, y: 10, face: { x: 40, y: 10 }, size: 'gross', objective: 'neben' },
    { id: 'w4', label: 'Waggon auf Gleis 2', x: 19, y: 11, face: { x: 19, y: 12 }, size: 'gross' },
    { id: 'c1', label: 'Container auf der Brache', x: 17, y: 29, face: { x: 17, y: 28 }, size: 'mittel' },
  ],
  objectives: [
    { id: 'haupt', label: 'Piece auf den Waggon auf Gleis 3', type: 'paint', spot: 'p1', format: 'piece', main: true },
    { id: 'tags', label: 'Tags auf Gleis 1 und an der Werkstattwand', type: 'paint-all', spots: ['t1', 't2'], format: 'tag' },
    { id: 'leise', label: 'Ohne einen einzigen Alarm', type: 'no-alarm' },
  ],
  guards: [
    { id: 'zaun', label: 'Wache am Zaun', route: [{ x: 13.5, y: 23.5, wait: 2 }, { x: 43.5, y: 23.5, wait: 3 }] },
    { id: 'gleise', label: 'Wache zwischen den Waggons', route: [{ x: 2.5, y: 10.5, wait: 1 }, { x: 38.5, y: 10.5, wait: 2 }, { x: 38.5, y: 20.5, wait: 1 }, { x: 24.5, y: 20.5, wait: 3 }, { x: 24.5, y: 15.5, wait: 0 }, { x: 2.5, y: 15.5, wait: 2 }] },
    { id: 'huette', label: 'Wache an der Hütte', lamp: true, route: [{ x: 14.5, y: 22.5 }], sweep: { center: 2.4, amp: 0.9, period: 9 } },
  ],
  escape: { length: 320, seedBase: 'depot-nord-flucht' },
};
