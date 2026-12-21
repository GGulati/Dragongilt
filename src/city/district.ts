import { Model, Surface, tau } from "./geometry";
import type { Port } from "../world";
const cream = 0xffe2ad,
  ivory = 0xfff2d6,
  indigo = 0x28637b,
  brick = 0xa24d33,
  gold = 0xe6a043,
  wood = 0x66372a;

// The three skylines draw on Bombay Fort, Old Goa's churches and the
// Dutch fortifications and layered rooflines of Colombo.
export function district(m: Model, port: Port, portrait: boolean) {
  const box = m.box.bind(m),
    drum = m.drum.bind(m),
    roof = m.roof.bind(m);
  const rear = portrait ? -15 : -11.2;
  const goa = port === "Goa",
    ceylon = port === "Colombo";
  m.using(Surface.Stone, () => {
    const stone = goa ? 0xb75e3c : ceylon ? 0x917b6c : 0xcda478;
    for (const s of [-1, 1]) {
      box(s * 14, 0, rear, 24, 1.57, 1.17, stone);
      box(s * 14, 1.57, rear, 24, 0.19, 1.34, cream);
      for (let i = 0; i < 32; i++)
        box(s * (2.31 + i * 0.75), 1.73, rear + 0.43, 0.47, 0.35, 0.3, stone);
      for (let i = 0; i < 3; i++) {
        const x = s * (2.65 + i * 8);
        drum(x, 0, rear, 1.45, 2.31, stone, 12, 1.09);
        drum(x, 2.29, rear, 1.26, 0.17, cream);
        for (const [a, b, c] of m.ring(x, 2.44, rear, 1.12, 12))
          box(a, b, c, 0.37, 0.39, 0.37, stone);
      }
    }
  });
  function steeple(x: number, h: number) {
    box(x, 0, 0, 1.31, h, 1.4, ivory);
    for (let i = 0; i < 4; i++)
      m.at(x, h - 1.26, 0, (i * tau) / 4, 1, () => {
        for (const s of [-1, 1])
          box(s * 0.234, 0, 0.711, 0.27, 0.94, 0.04, wood);
      });
    for (let i = 0; i <= 3; i++)
      box(x, (h * i) / 3, 0, 1.55, 0.17, 1.59, cream);
    drum(x, h, 0, 1, 0.26, brick, 8, 0.74);
    drum(x, h + 0.26, 0, 0.74, 1.48, goa ? brick : indigo, 8, 0.055);
    box(x, h + 1.61, 0, 0.084, 0.84, 0.084, gold);
    box(x, h + 2.15, 0, 0.49, 0.076, 0.084, gold);
  }
  m.at(goa ? -7.9 : 8.72, 0, rear - 2.9, 0.08, goa ? 1.28 : 1, () => {
    box(0, 0, -1.65, 5, 3.32, 6.6, goa ? ivory : cream);
    if (!ceylon) {
      roof(0, 3.32, -1.65, 5.34, 1.42, 7, brick);
      for (let k = 0; k < 3; k++)
        box(0, 3.24 + k * 0.43, 1.68, 4 - k, 0.44, 0.47, ivory);
      for (let k = -2; k < 3; k++) {
        box(k, 0, 1.76, 0.16, 3.37, 0.36, ivory);
        box(k, 2.04, 1.71, 0.4, 0.89, 0.045, wood);
      }
      steeple(2.18, 5.63);
      if (goa) steeple(-2.18, 5.63);
    } else {
      for (let k = 0; k < 4; k++) {
        const y = 3.23 + 1.22 * k;
        box(0, y, -1.65, 5 - k, 0.77, 6 - k, ivory);
        roof(0, y + 0.56, -1.65, 6.8 - k * 1.3, 0.86, 7.9 - k * 1.3, brick);
      }
      drum(0, 8.31, -1.65, 0.46, 1.1, gold, 12, 0.02);
    }
  });
  // A mechanical clock gives access to the game's settings.
  m.id = 10;
  m.at(portrait ? 5.64 : 2.64, 0, portrait ? -8.54 : -6.87, 0, 1, () => {
    box(0, 0, 0, 1.56, 3.56, 1.56, goa ? ivory : cream);
    for (let i = 0; i < 4; i++)
      m.at(0, 0, 0, (tau * i) / 4, 1, () => {
        m.panel(0, 2.18, 0.79, 1.13, 1.13, Surface.Clock);
        m.panel(0, 0.23, 0.79, 0.86, 1.41, Surface.Window);
        box(-0.733, 0, 0.723, 0.155, 3.56, 0.155, ivory);
      });
    for (const y of [0.09, 1.85, 3.55]) box(0, y, 0, 1.9, 0.18, 1.9, ivory);
    drum(0, 3.74, 0, 1.25, 0.47, indigo, 8, 0.69);
    drum(0, 4.21, 0, 0.67, 1.31, indigo, 8, 0.082);
    drum(0, 5.48, 0, 0.103, 0.44, gold, 6, 0.02);
  });
  m.id = 0;
}

export function countingHouse(m: Model) {
  m.id = 8;
  m.box(0, 0, 0, 2.26, 0.18, 1.81, 0xd7b083);
  m.box(0, 0.18, -0.18, 1.99, 1.19, 1.05, wood);
  for (const s of [-1, 1]) {
    m.panel(s * 0.49, 0.2, 0.36, 0.92, 1.12, Surface.Window);
    m.box(s * 0.98, 0, 0.72, 0.09, 1.44, 0.09, cream);
  }
  m.box(0, 0.18, 0.73, 2, 0.62, 0.36, wood);
  m.panel(0, 0.29, 0.921, 1.8, 0.43, Surface.Journal);
  m.roof(0, 1.39, 0, 2.49, 0.7, 2.04, indigo);
  // Open cream pages on the clerk's sloping desk and an upright quill.
  for (const s of [-1, 1])
    m.face(
      ivory,
      [0, 0.83, 1.1],
      [s * 0.47, 0.92, 1.1],
      [s * 0.47, 1.16, 0.67],
      [0, 1.05, 0.67],
    );
  m.beam([0.67, 0.79, 0.85], [0.94, 1.42, 0.81], 0.018, gold);
  m.face(ivory, [0.77, 1.02, 0.85], [1.14, 1.58, 0.8], [0.81, 1.39, 0.8]);
  m.id = 0;
}
