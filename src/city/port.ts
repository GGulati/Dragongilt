import { Model, tau, type Point } from "./geometry";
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
export type Site = {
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
    let low = m.ring(x, y, z, r * 0.87, 16);
    for (const [height, radius] of [
      [0.32, 1],
      [0.67, 0.94],
      [0.98, 0.68],
      [1.22, 0.27],
      [1.46, 0.02],
    ]) {
      const high = m.ring(x, y + r * height, z, r * radius, 16);
      m.band(low, high, height === 1.46 ? gold : color);
      low = high;
    }
    drum(x, y - 0.06, z, r * 0.91, 0.12, gold, 16);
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
      roof(0, 2.45, 0, 7.27, 1.51, 4.48, port === "Goa" ? clay : teal);
      for (const x of [-2.64, 2.64]) {
        tower(x, 1.32, 2.45, 0.55);
        flag(x, 3.92, 1.32, 1.32, clay);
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
    drum(0, 3.42, 0, 0.73, 0.34, limestone);
    dome(0, 3.77, 0, 0.73, gold);
  }
  function tavern() {
    box(0, 0, 0, 4.26, 0.24, 3.45, wood);
    box(0, 0.24, 0, 3.75, 2.47, 2.65, 0xe59248);
    for (const y of [0.28, 1.53]) {
      for (let i = -2; i <= 2; i++) {
        box(i * 0.72, y, 1.35, 0.49, 0.86, 0.07, ebony);
        box(i * 0.72, y + 0.26, 1.4, 0.32, 0.46, 0.05, 0xffb841);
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
    for (let i = 0; i < 4; i++) crate(-2.18 + i * 0.61, 2.34);
    crate(-1.57, 2.34, 0.52);
  }
  sites.forEach(({ x, z, size }, i) => {
    m.id = i + 1;
    m.at(x, 0, z, 0, size, [court, bank, tavern, market, warehouse][i]);
  });
  m.id = 0;
  function palm(x: number, z: number, h: number) {
    const lean = random() * 0.54 - 0.27;
    beam([x, 0, z], [x + lean, h, z], 0.08, wood);
    for (let i = 0; i < 8; i++)
      m.at(x + lean, h, z, (tau * i) / 8 + random() * 0.35, h / 2.7, () => {
        const tone = pick([0x43934d, 0x247760, 0x799f32, 0x46782f]);
        const end: Point = [1.29, -0.6 * random(), 0];
        const mid: Point = [0.6, 0.32, 0];
        for (const s of [-1, 1]) {
          const side: Point = [0.72, 0.14, 0.22 * s];
          m.face(tone, [0, 0, 0], mid, side);
          m.face(tone, mid, end, side);
        }
      });
  }
  function house(x: number, z: number, w: number, d: number, h: number) {
    const walls = pick([
      0xf3bc7a, 0xf7d79e, 0xe99b6a, 0xf5d5b4, 0xdfb38a, 0xa8caba,
    ]);
    const tile = pick([0xcb5932, 0xe47743, 0xa44732, 0xb34428, 0x68808a]);
    box(x, 0, z, w, h, d, walls);
    roof(x, h, z, w + 0.24, 0.28 * d, d + 0.24, tile, 0.68);
    box(x, h - 0.12, z, w + 0.08, 0.1, d + 0.08, wood);
    box(x, 0.03, z, w + 0.04, 0.14, d + 0.04, ochre);
    for (const s of [-1, 1]) {
      for (const i of [-1, 1]) {
        box(
          x + w * i * 0.32,
          h * 0.35,
          z + d * 0.505 * s,
          w * 0.146,
          0.43,
          0.04,
          windowBlue,
        );
        box(
          x + w * i * 0.32,
          h * 0.35 - 0.06,
          z + d * 0.515 * s,
          w * 0.185,
          0.066,
          0.11,
          limestone,
        );
      }
      box(
        x,
        0,
        z + d * 0.505 * s,
        w * 0.223,
        Math.min(h * 0.8, 0.97),
        0.05,
        wood,
      );
      box(x + s * w * 0.505, h * 0.46, z, 0.03, 0.42, 0.29, ebony);
    }
    if (random() < 0.32)
      box(x + w * 0.24, h, z - 0.24, 0.26, d * 0.37, 0.29, limestone);
  }
  function ship(x: number, z: number, angle: number, size: number) {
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
      const tip: Point = [-1.52, 3.63, -0.44],
        foot: Point = [-1.12, 0.94, -0.29],
        end: Point = [1.67, 1.56, 0.51],
        mid: Point = [-0.4, 1.91, 0.52];
      m.face(ivory, tip, foot, mid);
      m.face(0xffdfa3, foot, end, mid);
      m.face(limestone, end, tip, mid);
      m.face(0xee612a, [0, 4, 0], [0, 3.54, 0], [1, 3.78, 0]);
      beam([0, 3.42, 0], [2.32, 0.77, 0], 0.013, wood);
    });
  }
  // Stepped waterfront and wooden jetties.
  box(0, -1, -24, 86, 1, (quay + 24) * 2, 0xdeaa71);
  for (let x = -32; x <= 32; x += 1.5)
    box(x, -0.75, quay, 1.48, 0.84, 0.45, 0xb88b6c);
  for (const x of [-14, -4, 8, 16]) {
    const reach = 4.7 + random() * 2;
    for (let i = 0; i < reach; i += 0.34)
      box(x, -0.22, quay + i, 1.61, 0.23, 0.324, 0xb97141);
    for (let i = 0.52; i < reach; i += 1.36)
      for (const s of [-1, 1])
        drum(x + s * 0.78, -0.68, quay + i, 0.098, 0.97, wood, 6);
    crate(x - 0.29, quay + 1);
    crate(x + 0.29, quay + 1.63);
    ship(x - 1.96, quay + reach - 1.9, -1.22, 0.92);
  }
  for (let i = 0; i < 14; i++)
    ship(
      ((i % 7) - 3) * 7 + random() * 3,
      quay + 10 + Math.floor(i / 7) * 6 + random() * 3,
      random() * 3,
      0.54 + random() * 0.75,
    );
  ship(-11, quay + 4.37, 0.46, 1.13);
  for (const x of [-11, 12]) {
    box(x, 0, quay - 0.8, 0.27, 2.82, 0.27, wood);
    beam([x, 2.68, quay - 0.82], [x, 3.21, quay + 1.8], 0.11, wood);
    beam([x, 1.17, quay - 0.82], [x, 3, quay + 0.92], 0.066, wood);
    beam([x, 3.21, quay + 1.67], [x, 1.52, quay + 1.67], 0.019, ebony);
    crate(x, quay + 1.67, 1);
  }
  const free = (x: number, z: number, pad: number) =>
    sites.every(
      (s, i) =>
        Math.abs(s.x - x) > [3.82, 2.6, 2.37, 2.89, 2.47][i] * s.size + pad ||
        Math.abs(s.z - z) > [2.66, 2, 2.04, 2.04, 2.65][i] * s.size + pad,
    );
  // Low paving, courtyards and shaded lanes between blocks.
  for (const [i, s] of sites.entries()) {
    const w = [8.8, 6, 5.5, 6.65, 5.8][i] * s.size,
      d = [6.48, 4.89, 4.96, 4.74, 5.95][i] * s.size;
    // Keep aisles and courtyards selectable but outside the outline.
    m.id = -(i + 2);
    box(s.x, 0.012, s.z, w, 0, d, 0xf4cc91);
    for (const a of [-1, 1]) {
      box(s.x + a * (w / 2 - 0.09), 0.016, s.z, 0.068, 0, d, ochre);
      box(s.x, 0.016, s.z + a * (d / 2 - 0.09), w, 0, 0.068, ochre);
    }
  }
  m.id = 0;
  for (let i = 0; i < 850; i++) {
    const x = random() * 44 - 22,
      z = quay - random() * 30;
    box(
      x,
      0.008,
      z,
      0.12 + random() * 0.38,
      0,
      0.15,
      pick([0xc9986b, 0xefc28d]),
    );
  }
  for (let j = 0; j < 11; j++)
    for (let k = -9; k <= 9; k++) {
      const x = k * 3.29 + (j % 2 ? 1.42 : 0) + random() * 0.35,
        z = quay - 2.56 - j * 3.17 + random() * 0.38;
      if (!free(x, z, 1.8) || (Math.abs(x) < 1.9 && z > -10) || random() < 0.08)
        continue;
      const h = 0.84 + random() * 1.35;
      m.at(x, 0, z, random() * 0.22 - 0.11, 1, () =>
        house(0, 0, 1.8 + random() * 0.83, 1.67 + random() * 0.67, h),
      );
      if (random() < 0.55) palm(x - 1.46, z + 0.7, 2.25 + random() * 1.17);
    }
  for (let i = 0; i < 145; i++) {
    const x = random() * 43 - 21.5,
      z = quay - 0.87 - random() * 28;
    if (
      !free(x, z, 1.4) ||
      Math.abs(x) < 2.7 ||
      sites.some((s) => Math.abs(x - s.x) < 1 && z > s.z && z < s.z + 5.4)
    )
      continue;
    if (i % 4 === 0) palm(x, z, 2.15 + random() * 0.95);
    else {
      const r = 0.32 + random() * 0.54;
      drum(x, 0, z, 0.083, 1, wood, 5);
      drum(x, 0.62, z, 0.25, 0.54, pick([0x277659, 0x488044]), 7, r);
      drum(x, 1.16, z, r, 0.83, pick([0x509248, 0x95aa41, 0x59a05a]), 7, 0.12);
    }
  }
  for (const { x, z, size } of sites) {
    for (const s of [-1, 1]) {
      const px = x + s * 3.19 * size,
        pz = z + 2.16;
      if (free(px, pz, 0.17) && pz < quay) palm(px, pz, 2.82);
    }
  }
  for (let i = 0; i < 59; i++) {
    const { x, z, size } = sites[i % sites.length];
    const a = random() * tau;
    const px = x + Math.cos(a) * 3.43 * size,
      pz = z + Math.sin(a) * 2.64 * size;
    if (!free(px, pz, 0.08) || pz > quay - 0.18) continue;
    drum(
      px,
      0.02,
      pz,
      0.13,
      0.38,
      pick([ivory, teal, clay, gold, 0x364879]),
      6,
      0.085,
    );
    drum(px, 0.4, pz, 0.102, 0.15, wood, 6);
    drum(px, 0.51, pz, 0.125, 0.08, pick([ivory, clay, gold]), 6);
  }
  // A negative material index receives animated water in the fragment shader.
  m.id = -1;
  box(0, -0.5, 0, 200, 0, 200, 0x308999);
  return { m, sites, quay };
}
