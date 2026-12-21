import { district, countingHouse } from "./district";
import { roost, flightTable } from "./roost";
import { Model, Surface, tau, type Point } from "./geometry";
import { ports, type Port } from "../world";

const limestone = 0xffe1ae,
  ivory = 0xfff2cf,
  ochre = 0xd59152,
  gold = 0xffba35,
  wood = 0x804128,
  ebony = 0x452d32,
  windowBlue = 0x204356,
  teal = 0x16888a,
  clay = 0xc1502e;
const venues = ["Court", "Bank", "Tavern", "Market", "Warehouse"] as const;
export const destinations = [
  ...venues,
  "Atlas",
  "Cargo",
  "Journal",
  "Dragon",
  "Settings",
] as const;
type Site = {
  name: (typeof venues)[number];
  x: number;
  z: number;
  size: number;
};
export function plan(port: Port, portrait: boolean) {
  const coords = portrait
    ? [
        [-0.6, -10, 1],
        [4.35, -3.3, 0.87],
        [-4.65, -2, 0.92],
        [-1.6, 4, 0.98],
        [4.45, 9, 0.8],
      ]
    : [
        [-2.4, -7, 1],
        [6.75, -3.8, 1],
        [-8.6, 0.15, 1],
        [-0.25, 2.15, 1],
        [8.25, 4.55, 1],
      ];
  const sites: Site[] = venues.map((name, i) => ({
    name,
    x: coords[i][0],
    z: coords[i][1],
    size: coords[i][2],
  }));
  const quay = portrait ? 12 : 8;
  const m = new Model();
  const box = m.box.bind(m),
    roof = m.roof.bind(m),
    drum = m.drum.bind(m),
    beam = m.beam.bind(m);
  let seed = 792 + ports.indexOf(port) * 327;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (colors: number[]) =>
    colors[Math.floor(random() * colors.length)];
  function flag(x: number, y: number, z: number, h: number, color: number) {
    drum(x, y, z, 0.027, h, wood, 5);
    m.face(
      color,
      [x, y + h, z],
      [x, y + h * 0.6, z],
      [x + h * 0.76, y + h * 0.86, z + 0.12],
    );
    drum(x, y + h, z, 0.055, 0.1, gold, 6, 0.01);
  }
  function dome(x: number, y: number, z: number, r: number, color: number) {
    const n = r > 1 ? 40 : 20;
    let low = m.ring(x, y, z, r * 0.87, n);
    m.using(Surface.Metal, () => {
      for (const [height, radius] of [
        [0.14, 0.965],
        [0.32, 1],
        [0.5, 0.994],
        [0.67, 0.94],
        [0.83, 0.84],
        [0.98, 0.68],
        [1.1, 0.49],
        [1.22, 0.27],
        [1.35, 0.104],
        [1.46, 0.02],
      ]) {
        const high = m.ring(x, y + r * height, z, r * radius, n);
        m.band(low, high, height === 1.46 ? gold : color);
        if (r > 0.6 && height < 1.36)
          for (let j = 0; j < n; j += n / 10)
            beam(low[j], high[j], r * 0.012, gold);
        low = high;
      }
      drum(x, y - 0.06, z, r * 0.91, 0.12, gold, n);
      drum(x, y + 0.17 * r, z, 0.995 * r, 0.05 * r, gold, n);
    });
    drum(x, y + 1.29 * r, z, r * 0.08, r * 0.65, gold, 8, 0.015);
    drum(x, y + 1.54 * r, z, r * 0.13, r * 0.17, gold, 8, 0.07 * r);
  }
  function arch(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    color: number,
  ) {
    const r = w / 2;
    const points: Point[] = [
      [x - r, y, z],
      [x + r, y, z],
    ];
    for (let i = 0; i <= 8; i++)
      points.push([
        x + r * Math.cos((i * Math.PI) / 8),
        y + h - r + r * Math.sin((i * Math.PI) / 8),
        z,
      ]);
    m.face(color, ...points);
  }
  function arcades(w: number, d: number, y: number, h: number, n: number) {
    for (let k = 0; k < 4; k++)
      m.at(0, y, 0, (k * Math.PI) / 2, 1, () => {
        const width = k % 2 ? d : w,
          front = (k % 2 ? w : d) / 2;
        const count = k % 2 ? Math.max(2, Math.round((n * d) / w)) : n;
        for (let i = 0; i < count; i++) {
          const x = ((i + 0.5) / count - 0.5) * width;
          if (port === "Bombay") {
            m.panel(x, 0, front + 0.021, width / count, h, Surface.Window);
            box(
              x + (width / count) * 0.49,
              0,
              front + 0.08,
              0.068,
              h,
              0.14,
              ivory,
            );
            continue;
          }
          arch(x, 0, front + 0.012, (width / count) * 0.78, h, ochre);
          arch(
            x,
            0.01,
            front + 0.02,
            (width / count) * 0.59,
            h * 0.92,
            windowBlue,
          );
        }
      });
  }
  function tower(x: number, z: number, h: number, r: number) {
    drum(x, 0, z, r * 0.91, h, limestone, 8);
    for (const y of [h * 0.62, h - 0.24, h])
      drum(x, y, z, r * 1.09, 0.095, ochre, 8);
    drum(x, h, z, r * 1.18, 0.13, ivory, 8);
    drum(x, h + 0.13, z, r * 0.78, r * 1.25, windowBlue, 8);
    for (const [a, b, c] of m.ring(x, h + 0.12, z, r * 0.84, 8))
      drum(a, b, c, 0.053, r * 1.28, limestone, 5);
    drum(x, h + r * 1.25 + 0.11, z, r * 1.21, 0.1, ivory, 8);
    dome(x, h + r * 1.25 + 0.25, z, r, teal);
  }
  function court() {
    box(0, 0, 0, 7.4, 0.32, 4.9, ochre);
    box(0, 0.32, 0, 7.55, 0.14, 5, limestone);
    for (let i = 0; i < 5; i++)
      box(0, 0, 2.52 + i * 0.14, 2.6 - i * 0.09, 0.44 - i * 0.08, 0.18, ivory);
    box(0, 0.46, 0, 6.5, 1.77, 3.75, limestone);
    arcades(6.5, 3.75, 0.55, 1.46, 9);
    box(0, 2.2, 0, 6.84, 0.13, 4, ochre);
    box(0, 2.33, 0, 6.96, 0.14, 4.1, ivory);
    if (port === "Bombay") {
      box(0, 2.47, 0, 3.25, 0.96, 2.95, ivory);
      arcades(3.25, 2.95, 2.5, 0.8, 5);
      box(0, 3.43, 0, 3.54, 0.15, 3.2, ochre);
      drum(0, 3.55, 0, 1.37, 0.21, ivory, 16);
      dome(0, 3.76, 0, 1.38, teal);
      for (const x of [-3.1, 3.1])
        for (const z of [-1.8, 1.8]) tower(x, z, z > 0 ? 2.39 : 2.94, 0.52);
      for (const x of [-2.37, 2.37]) dome(x, 2.48, 0, 0.61, gold);
    } else {
      if (port === "Goa") {
        roof(0, 2.45, 0, 7.5, 1.51, 4.48, clay);
        for (const x of [-2.68, 2.68]) {
          box(x, 0, 1.32, 1.7, 3.41, 1.77, ivory);
          for (const y of [0.65, 2])
            m.panel(x, y, 2.222, 1.34, 1.26, Surface.Window);
          roof(x, 3.42, 1.32, 2.14, 1.11, 2.14, clay, 0.15);
          flag(x, 4.53, 1.32, 1.22, 0xb93830);
        }
        for (let k = 0; k < 4; k++)
          box(0, 2.44 + k * 0.33, 2.01, 3.1 - 0.65 * k, 0.34, 0.22, ivory);
      } else {
        for (let k = 0; k < 3; k++) {
          const y = 2.45 + k * 1.02;
          box(0, y, 0, 6 - k * 1.5, 0.54, 3.62 - k * 0.79, ochre);
          roof(0, y + 0.33, 0, 8.3 - k * 1.74, 1, 5.43 - k * 1.1, clay);
          for (const a of [-1, 1])
            beam(
              [a * (3.97 - k * 0.87), y + 0.3, 2.58 - k * 0.55],
              [a * (4.48 - k * 0.87), y + 0.92, 2.61 - k * 0.55],
              0.062,
              gold,
            );
        }
        drum(0, 5.83, 0, 0.23, 0.72, gold, 10, 0.018);
      }
    }
    box(0, 0.46, 1.96, 1.74, 2.04, 0.58, ivory);
    arch(0, 0.49, 2.26, 1.28, 1.85, ochre);
    arch(0, 0.49, 2.27, 1.07, 1.69, ebony);
    box(0, 2.5, 1.97, 1.98, 0.14, 0.86, gold);
    for (const x of [-2.12, 2.12]) {
      box(x, 0.47, 1.95, 0.34, 1.67, 0.04, 0xad2c37);
      box(x, 0.58, 1.98, 0.34, 0.08, 0.035, gold);
      box(x, 0.77, 1.98, 0.34, 0.04, 0.035, gold);
    }
    for (const x of [-1.28, 1.28]) flag(x, 2.46, 1.9, 1.25, 0xca2943);
  }
  function bank() {
    for (let i = 0; i < 4; i++)
      box(0, i * 0.12, 0, 4.95 - i * 0.19, 0.12, 3.96 - i * 0.18, limestone);
    box(0, 0.48, -0.33, 3.77, 1.87, 2.33, 0xba7650);
    arch(0, 0.49, 0.86, 0.89, 1.54, ebony);
    for (const z of [-1.34, 1.32])
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 0.757;
        drum(x, 0.48, z, 0.14, 1.85, ivory, 8, 0.104);
        for (const y of [0.48, 2.13]) box(x, y, z, 0.37, 0.18, 0.37, limestone);
      }
    box(0, 2.3, 0, 4.41, 0.31, 3.27, ivory);
    roof(0, 2.61, 0, 4.72, 0.96, 3.54, 0x376573);
    m.face(limestone, [-2.25, 2.6, 1.78], [2.25, 2.6, 1.78], [0, 3.46, 1.78]);
    for (const i of [-1, 1])
      beam([i * 2.29, 2.6, 1.78], [0, 3.48, 1.78], 0.074, ivory);
    box(0, 2.58, 1.78, 4.6, 0.1, 0.22, gold);
    m.panel(0, 2.64, 1.8, 1.71, 0.41, Surface.Bank);
    drum(0, 3.42, 0, 0.73, 0.34, limestone);
    dome(0, 3.77, 0, 0.73, gold);
  }
  function tavern() {
    box(0, 0, 0, 4.26, 0.24, 3.45, wood);
    box(0, 0.24, 0, 3.75, 2.47, 2.65, 0xe59248);
    for (const y of [0.28, 1.53]) {
      for (let i = -2; i <= 2; i++) {
        box(i * 0.72, y, 1.35, 0.49, 0.86, 0.07, ebony);
        m.using(Surface.Lamp, () =>
          box(i * 0.72, y + 0.26, 1.4, 0.32, 0.46, 0.05, 0xffb841),
        );
        box(i * 0.72, y + 0.26, 1.44, 0.04, 0.46, 0.03, wood);
      }
      for (const x of [-1.75, -1.03, -0.34, 0.34, 1.03, 1.75])
        box(x, y, 1.64, 0.095, 1.2, 0.095, wood);
    }
    box(0, 1.46, 0.13, 4.32, 0.17, 3.28, wood);
    box(0, 2, 0.1, 4.19, 0.09, 3.28, wood);
    for (let i = -9; i <= 9; i++)
      box(i * 0.218, 1.61, 1.72, 0.045, 0.4, 0.05, wood);
    roof(0, 2.73, 0, 4.65, 1.17, 3.81, 0xc12c27, 0.64);
    for (const s of [-1, 1]) {
      box(0, 2.66, s * 1.86, 4.57, 0.1, 0.12, wood);
      for (let j = 0; j < 3; j++)
        beam(
          [s * 1.49, 3.91, 0],
          [s * 2.31, 2.75, (j - 1) * 1.88],
          0.04,
          ochre,
        );
    }
    box(0, 3.87, 0, 3.07, 0.1, 0.13, gold);
    box(-1.16, 3, 0, 0.46, 1.25, 0.48, limestone);
    box(-1.16, 4.25, 0, 0.58, 0.16, 0.57, wood);
    flag(1.2, 3.84, 0, 1.13, clay);
    for (let i = -3; i <= 3; i++)
      box(i * 0.55, 1.34, 1.95, 0.55, 0.12, 0.84, i % 2 ? 0xb22039 : ivory);
    box(0, 1.5, 1.8, 2.76, 0.64, 0.08, wood);
    m.panel(0, 1.53, 1.85, 2.69, 0.58, Surface.Tavern);
    for (const x of [-1.86, 1.86]) {
      beam([x, 2.39, 1.36], [x, 2.39, 2.17], 0.045, wood);
      drum(x, 1.87, 2.13, 0.147, 0.44, 0xffb529, 6);
      drum(x, 2.29, 2.13, 0.2, 0.094, clay, 6, 0.11);
    }
    for (const x of [-1.84, 1.84]) drum(x, 0.05, 2.01, 0.19, 0.53, wood, 8);
  }
  function market() {
    const colors = [0xc72746, 0xff9423, 0x008693, 0x4953a2];
    for (let i = 0; i < 6; i++) {
      const x = ((i % 3) - 1) * 1.91,
        z = (i < 3 ? -1 : 1) * 1.14;
      const y = i === 1 ? 2 : 1.28;
      for (const a of [-0.72, 0.72])
        for (const b of [-0.54, 0.54])
          box(x + a, 0.03, z + b, 0.066, y, 0.066, wood);
      box(x, 0.03, z + 0.3, 1.56, 0.51, 0.48, wood);
      for (let j = 0; j < 5; j++)
        drum(
          x + (j - 2) * 0.29,
          0.54,
          z + 0.34,
          0.128,
          0.17,
          pick([0xffc033, 0xc62b18, 0x77a133]),
          6,
          0.07,
        );
      const color = colors[[1, 0, 2, 2, 3, 0][i]];
      for (const j of [-1, 1])
        beam(
          [x + 0.87 * j, y, z - 0.85],
          [x + 0.87 * j, y, z + 0.85],
          0.046,
          wood,
        );
      m.using(Surface.Lamp, () => {
        for (const s of [-1, 1])
          drum(x + s * 0.76, y - 0.31, z + 0.68, 0.069, 0.19, 0xff8c1c, 8);
      });
      m.using(Surface.Canvas, () => {
        for (let k = 0; k < 7; k++) {
          const a = x - 0.91 + k * 0.26,
            b = a + 0.26;
          const fabric = k % 2 ? ivory : color;
          m.face(
            fabric,
            [a, y, z + 0.81],
            [b, y, z + 0.81],
            [b, y + 0.48, z],
            [a, y + 0.48, z],
          );
          m.face(
            fabric,
            [a, y + 0.48, z],
            [b, y + 0.48, z],
            [b, y, z - 0.81],
            [a, y, z - 0.81],
          );
          m.face(
            fabric,
            [a, y, z + 0.81],
            [a, y - 0.18, z + 0.81],
            [b, y - 0.18, z + 0.81],
            [b, y, z + 0.81],
          );
        }
      });
      if (i < 3) flag(x, y + 0.47, z, 0.91, color);
    }
  }
  function crate(x: number, z: number, y = 0) {
    box(x, y, z, 0.53, 0.52, 0.53, ochre);
    for (const a of [-0.19, 0.19]) box(x + a, y, z, 0.045, 0.54, 0.55, wood);
    beam([x - 0.2, y, z + 0.28], [x + 0.2, y + 0.51, z + 0.28], 0.034, wood);
  }
  function warehouse() {
    for (const x of [-1.22, 1.22]) {
      box(x, 0, 0, 2.3, 1.65, 3.75, 0xb76937);
      for (let i = -3; i <= 3; i++)
        box(x + i * 0.3, 0.05, 1.88, 0.058, 1.55, 0.042, wood);
      box(x, 0, 1.93, 1.25, 1.32, 0.05, ebony);
      box(x, 0.16, 1.97, 1.07, 1.13, 0.04, wood);
      for (const s of [-1, 1])
        beam([x + s * 0.47, 0.17, 2], [x - s * 0.47, 1.25, 2], 0.04, ochre);
      m.at(x, 1.65, 0, Math.PI / 2, 1, () =>
        roof(0, 0, 0, 4.21, 0.92, 2.44, 0x3c7078, 1),
      );
      m.face(
        limestone,
        [x - 1.2, 1.65, 1.99],
        [x + 1.2, 1.65, 1.99],
        [x, 2.57, 1.99],
      );
      box(x, 1.82, 2, 0.39, 0.36, 0.04, windowBlue);
      box(x, 2.56, 0, 0.12, 0.12, 4.24, ochre);
      for (const s of [-1, 1])
        for (const j of [-1.17, 0, 1.17])
          beam([x, 2.58, j], [x + s * 1.19, 1.68, j], 0.035, 0x86a19d);
    }
    box(0, 1.28, 2.04, 3.47, 0.54, 0.09, wood);
    m.panel(0, 1.31, 2.096, 3.4, 0.49, Surface.Warehouse);
    for (let i = 0; i < 4; i++) crate(-2.18 + i * 0.61, 2.34);
    crate(-1.57, 2.34, 0.52);
  }
  sites.forEach(({ x, z, size }, i) => {
    m.id = i + 1;
    m.at(x, 0, z, 0, size, [court, bank, tavern, market, warehouse][i]);
  });
  m.id = 0;
  function palm(x: number, z: number, h: number) {
    const lean = random() * 0.79 - 0.395;
    for (let i = 0; i < 5; i++) {
      const a = i / 5,
        b = (i + 1) / 5;
      beam(
        [x + lean * a * a, h * a, z],
        [x + lean * b * b, h * b, z],
        0.098 - 0.009 * i,
        i % 2 ? wood : 0x926442,
      );
    }
    m.using(Surface.Leaf, () => {
      for (let i = 0; i < 13; i++)
        m.at(x + lean, h, z, (tau * i) / 13 + random() * 0.28, h / 2.89, () => {
          const tone = pick([0x3e713c, 0x335b32, 0x829133, 0x4c762a, 0x496432]);
          const length = 0.89 + random() * 0.57,
            lift = i % 3 === 0 ? 0.91 : 0.37 + random() * 0.23;
          const path = (a: number, side: number): Point => [
            length * a,
            lift * 3 * a * (1 - a) - 0.46 * a * a - 0.17 * Math.abs(side),
            side * 0.245 * Math.sin(Math.PI * a),
          ];
          for (let k = 0; k < 8; k++) {
            const a = k / 8,
              b = (k + 1) / 8;
            for (const side of [-1, 1]) {
              const notch = (k % 2 ? 0.75 : 1) * side;
              const tip = path(b, notch);
              tip[0] += 0.08;
              tip[1] -= 0.055;
              const fringe = path(a, side * 0.44);
              m.face(tone, path(a, 0), path(b, 0), tip, fringe);
            }
          }
        });
    });
  }
  function house(x: number, z: number, w: number, d: number, h: number) {
    const walls = pick(
      port === "Bombay"
        ? [0xdfad82, 0xc78651, 0xd3966d, 0xe6cd98]
        : port === "Goa"
          ? [0xffeedd, 0xf4b136, 0xbf5942, 0x92b6bd, 0xeff7e1]
          : [0xc58654, 0xdbc3a2, 0xdeaf8f],
    );
    const tile = pick(
      port === "Colombo"
        ? [0x925e45, 0x824436, 0x604c45]
        : [0xb15e41, 0xc86b45, 0x993e2b, 0xa54b36, 0x7c4438],
    );
    const levels = h > 1.59 ? 2 : 1;
    const high = h * 0.48 + levels * 0.91;
    box(x, 0, z, w, high, d, walls);
    if (port === "Colombo")
      box(x, high - 0.41, z, w + 0.19, 0.075, d + 0.16, ivory);
    box(x, high - 0.11, z, w + 0.17, 0.13, d + 0.17, wood);
    roof(
      x,
      high,
      z,
      w + 0.39,
      0.37 * d,
      d + 0.39,
      tile,
      port === "Colombo" ? 0.27 : 0.68,
    );
    box(
      x,
      high + d * 0.37,
      z,
      w * (port === "Colombo" ? 0.29 : 0.71),
      0.068,
      0.098,
      tile,
    );
    box(x, 0.015, z, w + 0.08, 0.18, d + 0.08, 0x876956);
    for (let k = 0; k < 4; k++)
      m.at(x, 0, z, (k * tau) / 4, 1, () => {
        const wide = k % 2 ? d : w,
          front = (k % 2 ? w : d) / 2;
        for (let j = 0; j < levels; j++) {
          const y = (j * high) / levels;
          if (j === 1) box(0, y, front, wide + 0.07, 0.083, 0.11, wood);
          if (port === "Bombay" && (j || k === 0)) {
            for (const a of [-1, 0, 1])
              m.panel(
                wide * a * 0.32,
                y + 0.13,
                front + 0.015,
                wide * 0.32,
                high / levels - 0.21,
                Surface.Window,
              );
          } else {
            for (const a of [-1, 1]) {
              const cx = a * wide * 0.267;
              box(cx, y + 0.39, front, 0.41, 0.59, 0.033, ivory);
              box(cx, y + 0.44, front + 0.021, 0.31, 0.48, 0.03, windowBlue);
              box(cx, y + 1, front + 0.045, 0.58, 0.059, 0.19, wood);
              if (port === "Goa")
                for (const s of [-1, 1])
                  box(
                    cx + s * 0.21,
                    y + 0.44,
                    front + 0.04,
                    0.098,
                    0.49,
                    0.039,
                    teal,
                  );
            }
          }
        }
      });
    if (port === "Colombo" && random() < 0.76) {
      for (const a of [-1, 1])
        m.using(Surface.Lamp, () =>
          box(w * a * 0.267, 0.5, d * 0.52, 0.24, 0.39, 0.045, 0xffaa44),
        );
    }
    if (port !== "Bombay") box(0, 0, d * 0.5 + 0.02, 0.46, 0.93, 0.06, wood);
    if (levels > 1 && port !== "Colombo") {
      box(0, high * 0.51, d * 0.54, w, 0.13, 0.38, wood);
      box(0, high * 0.5 + 0.43, d * 0.5 + 0.26, w, 0.09, 0.07, wood);
      for (let j = 0; j < 7; j++)
        box(
          ((j - 3) * w) / 6,
          high * 0.51,
          d * 0.5 + 0.26,
          0.049,
          0.42,
          0.047,
          wood,
        );
    }
  }
  function ship(x: number, z: number, angle: number, size: number) {
    m.id = 0;
    m.at(x, -0.49, z, angle, size, () => {
      const rim: Point[] = [
        [-2.12, 0.58, 0],
        [-1.37, 0.44, -0.58],
        [1.25, 0.44, -0.58],
        [2.38, 0.76, 0],
        [1.25, 0.44, 0.58],
        [-1.37, 0.44, 0.58],
      ];
      m.band(
        rim.map(([x, , z]) => [x * 0.78, -0.13, z * 0.68]),
        rim,
        ebony,
      );
      m.face(ochre, ...rim.slice().reverse());
      for (let i = 0; i < 6; i++) beam(rim[i], rim[(i + 1) % 6], 0.048, wood);
      beam([0, 0, 0], [0, 4, 0], 0.048, wood);
      beam([-1.55, 3.7, -0.44], [1.68, 1.58, 0.51], 0.037, wood);
      m.using(Surface.Canvas, () => {
        function sail(u: number, v: number): Point {
          return [
            -1.51 + u * 3.18 + 0.39 * v * (1 - u),
            3.67 - u * 2.13 - 2.72 * v * (1 - u),
            -0.43 +
              u * 0.95 +
              0.16 * v * (1 - u) +
              0.63 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v),
          ];
        }
        for (let j = 0; j < 9; j++) {
          for (let k = 0; k < 6; k++) {
            const u = j / 9,
              v = k / 6;
            m.face(
              k === 5 ? 0xc18e51 : 0xffe5b8,
              sail(u, v),
              sail(u, v + 1 / 6),
              sail(u + 1 / 9, v + 1 / 6),
              sail(u + 1 / 9, v),
            );
          }
        }
      });
      for (const x of [-0.9, 0.73])
        for (const s of [-1, 1])
          beam([x, 0.41, s * 0.5], [0, 3.53, 0], 0.013, wood);
      box(1.12, 0.43, 0, 0.57, 0.32, 0.77, wood);
      for (const s of [-1, 1])
        beam([-1.46, 0.6, 0.49 * s], [1.24, 0.6, 0.49 * s], 0.031, ochre);
      m.face(0xee612a, [0, 4, 0], [0, 3.54, 0], [1, 3.78, 0]);
      beam([0, 3.42, 0], [2.32, 0.77, 0], 0.013, wood);
    });
  }
  district(m, port, portrait);
  const desk = portrait ? [3.34, 2.65] : [3.39, 5.86];
  m.at(desk[0], 0, desk[1], -0.09, 1, () => countingHouse(m));
  const perch = portrait ? -3.64 : -6.05;
  m.id = 9;
  m.at(perch, 0, quay - 0.87, -0.02, portrait ? 0.91 : 1, () => roost(m));
  m.id = 6;
  m.at(
    perch + (portrait ? 3.14 : 3.52),
    0,
    quay + 0.58,
    0.05,
    portrait ? 0.9 : 1,
    () => flightTable(m),
  );
  m.id = 0;
  // Stepped waterfront and wooden jetties.
  m.using(Surface.Paving, () =>
    box(0, -1, -24, 86, 1, (quay + 24) * 2, 0xd6b689),
  );
  for (let x = -32; x <= 32; x += 1.5)
    m.using(Surface.Stone, () =>
      box(x, -0.75, quay, 1.49, 0.84, 0.45, 0xc09c7b),
    );
  m.panel(
    portrait ? 6.94 : -10.58,
    -0.46,
    quay + 0.235,
    4.22,
    0.54,
    Surface.Port,
  );
  for (const x of portrait ? [-13, -6.96, 3.27, 12] : [-14, 1.25, 6.75, 16]) {
    m.id = 7;
    const reach = 4.7 + random() * 2;
    for (const dx of [-0.58, 0.58])
      box(x + dx, -0.36, quay + reach / 2, 0.19, 0.16, reach, wood);
    for (let i = 0; i < reach; i += 0.34)
      m.using(Surface.Timber, () =>
        box(x, -0.22, quay + i, 1.61, 0.23, 0.328, 0xb97141),
      );
    for (let i = 0.52; i < reach; i += 1.36)
      for (const s of [-1, 1])
        drum(x + s * 0.78, -0.68, quay + i, 0.098, 0.97, wood, 6);
    crate(x - 0.29, quay + 1);
    crate(x + 0.29, quay + 1.63);
    for (let j = 0; j < 4; j++) crate(x - 0.96 + j * 0.61, quay - 0.56);
    crate(x - 0.35, quay - 0.56, 0.52);
    for (let j = 0; j < 3; j++)
      drum(x + 0.71, -0.04, quay + 0.43 + j * 0.5, 0.23, 0.65, wood, 10);
    if (x !== 1.25) ship(x - 1.85, quay + reach - 1.7, -1.22, 0.92);
  }
  for (let i = 0; i < 14; i++)
    ship(
      ((i % 7) - 3) * 7 + random() * 3,
      quay + 10 + Math.floor(i / 7) * 6 + random() * 3,
      random() * 3,
      0.54 + random() * 0.75,
    );
  ship(-10.53, quay + 4.67, 0.39, 1.13);
  if (portrait) ship(-3.94, quay + 5.66, 0.28, 1.08);
  m.id = 7;
  for (const x of [-11, 12]) {
    box(x, 0, quay - 0.8, 0.27, 2.82, 0.27, wood);
    beam([x, 2.68, quay - 0.82], [x, 3.21, quay + 1.8], 0.11, wood);
    beam([x, 1.17, quay - 0.82], [x, 3, quay + 0.92], 0.066, wood);
    beam([x, 3.21, quay + 1.67], [x, 1.52, quay + 1.67], 0.019, ebony);
    crate(x, quay + 1.67, 1);
  }
  m.id = 0;
  const free = (x: number, z: number, pad: number) =>
    Math.hypot(x - perch, z - quay + 0.87) > 2.5 + pad &&
    Math.hypot(x - desk[0], z - desk[1]) > 1.41 + pad &&
    Math.hypot(x - (portrait ? 5.64 : 2.64), z + (portrait ? 8.54 : 6.87)) >
      1.12 + pad &&
    Math.abs(z + (portrait ? 15 : 11.2)) > 1 + pad &&
    sites.every(
      (s, i) =>
        Math.abs(s.x - x) > [3.82, 2.6, 2.37, 2.89, 2.47][i] * s.size + pad ||
        Math.abs(s.z - z) > [2.66, 2, 2.04, 2.04, 2.65][i] * s.size + pad,
    );
  // Low paving, courtyards and shaded lanes between blocks.
  for (const [i, s] of sites.entries()) {
    const w = [8.8, 6, 5.5, 6.65, 5.8][i] * s.size,
      d = [6.48, 4.89, 4.96, 4.74, 5.95][i] * s.size;
    // Give the entire courtyard the same destination as its building.
    m.id = -(i + 2);
    m.using(Surface.Paving, () => box(s.x, 0.012, s.z, w, 0, d, 0xf7d4a7));
    for (const a of [-1, 1]) {
      box(s.x + a * (w / 2 - 0.09), 0.016, s.z, 0.068, 0, d, ochre);
      box(s.x, 0.016, s.z + a * (d / 2 - 0.09), w, 0, 0.068, ochre);
    }
  }
  m.id = 0;
  for (let j = 0; j < 14; j++)
    for (let k = -9; k <= 9; k++) {
      const x = k * 3.29 + (j % 2 ? 1.42 : 0) + random() * 0.35,
        z = quay - 2.56 - j * 3.17 + random() * 0.38;
      if (
        (z < -10 && Math.abs(x - (port === "Goa" ? -7.9 : 8.72)) < 3.9) ||
        !free(x, z, 1.67) ||
        (Math.abs(x) < 1.9 && z > -10) ||
        random() < 0.08
      )
        continue;
      const h = 0.84 + random() * 1.35;
      m.at(x, 0, z, random() * 0.22 - 0.11, 1, () =>
        house(0, 0, 1.8 + random() * 0.83, 1.67 + random() * 0.67, h),
      );
      if (random() < 0.34) palm(x - 1.46, z + 0.7, 2.25 + random() * 1.17);
    }
  for (let i = 0; i < 70; i++) {
    const x = random() * 43 - 21.5,
      z = quay - 0.87 - random() * 28;
    if (
      !free(x, z, 1.4) ||
      Math.abs(x) < 2.7 ||
      sites.some((s) => Math.abs(x - s.x) < 1 && z > s.z && z < s.z + 5.4)
    )
      continue;
    if (i % 2 === 0) palm(x, z, 2.15 + random() * 0.95);
    else {
      const r = 0.32 + random() * 0.54;
      drum(x, 0, z, 0.083, 1, wood, 5);
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4,
          x1 = x + Math.sin(a) * r * 0.59,
          z1 = z + Math.cos(a) * r * 0.59;
        const y = 1 + random() * 0.65;
        drum(x1, y - 0.42, z1, 0.11, 0.5, 0x334e2c, 5, r * 0.72);
        drum(
          x1,
          y + 0.08,
          z1,
          r * 0.72,
          0.41,
          pick([0x638239, 0x7a8f43, 0x456135]),
          5,
          0.082,
        );
      }
    }
  }
  for (const { x, z, size } of sites) {
    for (const s of [-1, 1]) {
      const px = x + s * 3.19 * size,
        pz = z + 2.16;
      if (free(px, pz, 0.17) && pz < quay) palm(px, pz, 2.82);
    }
  }
  // Turbans, sashes, draped shawls and a couple of loads on the quay.
  for (let i = 0; i < 135; i++) {
    const { x, z, size } = sites[i % sites.length];
    const a = random() * tau;
    const px = x + Math.cos(a) * (3.05 + random() * 0.85) * size,
      pz = z + Math.sin(a) * (2.34 + random() * 0.74) * size;
    if (!free(px, pz, 0.075) || pz > quay - 0.22) continue;
    m.at(px, 0.018, pz, a, 0.86 + random() * 0.27, () => {
      const cloth = pick([
          ivory,
          teal,
          0x9d2140,
          0xd6552d,
          0x3b5c91,
          0xffad40,
          0x51446c,
        ]),
        shawl = pick([0xf0b55e, ivory, clay]);
      const skin = pick([0x9c5e39, 0x743e29, 0xbc7951]);
      for (const foot of [-1, 1]) {
        beam(
          [foot * 0.043, 0.249, 0],
          [foot * 0.06, 0.027, foot * 0.075],
          0.037,
          ivory,
        );
        beam(
          [foot * 0.082, 0.385, 0],
          [foot * 0.134, 0.243, 0.054],
          0.033,
          cloth,
        );
        beam(
          [foot * 0.134, 0.243, 0.054],
          [foot * 0.078, 0.198, 0.1],
          0.022,
          skin,
        );
      }
      drum(0, 0.096, 0, 0.115, 0.16, cloth, 8, 0.079);
      drum(0, 0.25, 0, 0.076, 0.163, cloth, 8, 0.104);
      drum(0, 0.24, 0, 0.091, 0.039, shawl, 8);
      beam([-0.089, 0.42, 0], [0.064, 0.255, 0.086], 0.03, shawl);
      drum(0, 0.408, 0, 0.06, 0.122, skin, 8, 0.081);
      drum(0, 0.51, 0, 0.088, 0.071, shawl, 8, 0.069);
      if (i % 7 === 0) drum(0, 0.58, 0, 0.089, 0.127, ochre, 9, 0.192);
    });
  }
  const lamps: number[] = [];
  for (const { x, z, size } of sites) {
    for (const s of [-1, 1]) {
      const px = x + 2.48 * s * size,
        pz = z + 2.21 * size;
      lamps.push(px, 1.64, pz);
      drum(px, 0, pz, 0.048, 1.53, wood, 6);
      drum(px, 0, pz, 0.135, 0.24, ochre, 6);
      m.using(Surface.Lamp, () => drum(px, 1.49, pz, 0.134, 0.31, 0xffb643, 6));
      drum(px, 1.79, pz, 0.199, 0.18, wood, 6, 0.019);
    }
  }
  // The coconut groves extend past the walls. Irregular overlapping crowns
  // break the straight roof lines against the distant hillside.
  for (let i = 0; i < 180; i++) {
    const x = ((i % 24) - 12) * 2.3 + random() * 1.84;
    const z =
      (portrait ? -19.5 : -16.2) - Math.floor(i / 24) * 2.01 - random() * 1.84;
    if (i % 7 === 0) palm(x, z, 3 + random() * 2);
    for (let k = 0; k < 4; k++) {
      const px = x + random() * 1.47 - 1,
        pz = z + random() * 1.56 - 1;
      const h = 1 + random() * 1.65 + Math.max(0, -z - 22) * 0.24,
        r = 0.74 + random() * 0.91;
      const lower = m.ring(px, h * 0.5, pz, r * 0.92, 7);
      const rim = m.ring(px, h, pz, r, 7);
      const crown = m.ring(px + 0.22, h + 0.69, pz, r * 0.45, 7);
      for (const p of rim) p[1] += random() * 0.62;
      m.band(lower, rim, 0x304932);
      m.band(rim, crown, pick([0x364e3f, 0x507347, 0x465537, 0x366247]));
      m.face(0x62814b, ...crown.reverse());
    }
  }
  // Reserve -1 for the water plane.
  m.id = -1;
  box(0, -0.5, 0, 200, 0, 200, 0x308999);
  return { m, quay, lamps };
}
