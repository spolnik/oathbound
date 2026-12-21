import { kit, type Skill } from "./abilities";
import { names } from "./game";

// Entries follow each character's skill book, excluding their basic attack.
// The same phrase drives visual accents and musical intervals at release.
const chants = [
  "ward wall",
  "rain sight",
  "slash fangs",
  "light bells",
  "rain gust",
  "wall ward",
  "tide bells",
  "gust chains",
  "wall fangs",
  "rain sight",
  "slash quake crown",
  "light bells wings",
  "rain dust",
  "slash chains",
  "wall void",
  "quake frost",
  "fire gust",
  "rain fire crown",
  "void tide eclipse",
  "thorn venom",
  "wall thorn",
  "tide light",
  "slash eclipse",
  "ward sight",
  "rain venom",
  "slash fangs",
  "light tide",
  "rain frost sight",
  "wall light wings",
  "ward quake",
  "rain sight",
  "slash fire",
  "tide bells",
  "quake chains",
  "rain light",
  "wall frost",
  "light fire",
  "ward bells wall",
  "storm quake storm",
  "rain thorn",
  "slash chains",
  "tide gust",
  "wall fangs",
  "rain venom",
  "slash quake",
  "storm gust",
  "fire dust",
  "rain fangs venom",
  "slash fire crown",
  "thorn venom dust",
  "rain dust gust",
  "thorn light wings",
  "wall ward",
  "void fire eclipse",
  "slash quake fire",
  "quake storm crown",
  "rain venom",
  "void bells eclipse",
  "ward slash chains",
  "quake fire crown",
  "fire fangs fire",
  "frost tide frost",
  "venom quake wall",
  "storm gust storm",
  "venom thorn",
  "frost tide gust",
  "venom void eclipse",
  "quake fire chains",
];
export const timbres = {
  wall: [0xe9c384, 98],
  ward: [0x60dcff, 196],
  rain: [0xffe6aa, 440],
  sight: [0xc6ff77, 523],
  slash: [0xff8939, 147],
  fangs: [0xff3f3a, 110],
  light: [0xfff0a3, 392],
  bells: [0xffc258, 587],
  gust: [0x7dffe7, 293],
  tide: [0x71dfff, 330],
  chains: [0x9ca5e9, 131],
  quake: [0xff8144, 65],
  crown: [0xffb637, 165],
  wings: [0xffffdf, 494],
  dust: [0xf6b058, 262],
  void: [0x955bff, 73],
  frost: [0x80eaff, 659],
  fire: [0xff520c, 82],
  eclipse: [0xba55ff, 87],
  thorn: [0x59ff94, 185],
  venom: [0xafff39, 247],
  storm: [0x82c4ff, 123],
} as const;
export type Accent = keyof typeof timbres;
export type Motif = {
  kind: Accent;
  key: number;
  notes: number[];
  rays: number;
  turn: number;
};
const phrases = [
  [0, 7, 12],
  [0, 3, 7],
  [12, 7, 0],
  [0, 12, 15],
  [7, 3, 0],
  [0, 5, 12],
  [0, -5, 7],
];
const books = names.map((_, id) =>
  chants[id].split(" ").map((word, i) => {
    const key = id * 4 + i;
    return {
      kind: word as Accent,
      key,
      notes: phrases[(id + i * 2) % phrases.length],
      rays: 5 + ((id * 3 + i * 5) % 8),
      turn: (id + i) % 2 ? -1 : 1,
    };
  }),
);
export function motif(id: number, skill?: Skill): Motif | undefined {
  if (!skill?.cooldown) return;
  return books[id]?.[
    Math.max(0, kit(id).findIndex((s) => s.name === skill.name) - 1)
  ];
}
