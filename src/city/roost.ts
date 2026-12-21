import { Model, Surface, tau, type Point } from "./geometry";

// Asha sits on the old sea bastion, tail wrapped around its parapet.
export function roost(m: Model) {
  const drum = m.drum.bind(m),
    beam = m.beam.bind(m);
  const indigo = 0x1f4384,
    blue = 0x3b7db9,
    light = 0x73b6c6,
    gold = 0xf2af46,
    ivory = 0xffedbc;
  m.using(Surface.Stone, () => {
    drum(0, -0.65, 0, 2.53, 1.12, 0xb68f75, 24, 2.29);
    drum(0, 0.47, 0, 2.4, 0.14, 0xffdcaa, 24);
    drum(0, 0.61, 0, 2.19, 0.07, 0x915037, 24);
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16;
      m.at(2.21 * Math.sin(a), 0.61, 2.21 * Math.cos(a), -a, 1, () =>
        m.box(0, 0, 0, 0.45, 0.23, 0.32, 0xd7b077),
      );
    }
  });
  // Join elliptical sections along a curved spine.
  type Joint = [number, number, number, number, number];
  function spine(controls: Joint[], color: number) {
    const nodes: Joint[] = [];
    for (let i = 0; i < controls.length - 1; i++) {
      const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(
        (j) => controls[Math.min(controls.length - 1, Math.max(0, j))],
      );
      for (let k = 0; k < 4; k++) {
        const t = k / 4;
        nodes.push(
          b.map(
            (p, j) =>
              p +
              0.5 *
                t *
                (c[j] -
                  a[j] +
                  t *
                    (2 * a[j] -
                      5 * p +
                      4 * c[j] -
                      d[j] +
                      t * (3 * (p - c[j]) + d[j] - a[j]))),
          ) as Joint,
        );
      }
    }
    nodes.push(controls.at(-1)!);
    let prev: Point[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const [x, y, z, r, h] = nodes[i],
        a = nodes[Math.max(0, i - 1)],
        b = nodes[Math.min(nodes.length - 1, i + 1)];
      const angle = Math.atan2(b[2] - a[2], b[0] - a[0]);
      const ring: Point[] = Array.from({ length: 16 }, (_, j) => {
        const theta = (j * tau) / 16;
        return [
          x - Math.sin(angle) * Math.cos(theta) * r,
          y + Math.sin(theta) * h,
          z + Math.cos(angle) * Math.cos(theta) * r,
        ];
      });
      if (i > 0)
        for (let j = 0; j < 16; j++) {
          const k = (j + 1) % 16;
          m.face(
            j > 9 && j < 14 ? light : color,
            prev[j],
            prev[k],
            ring[k],
            ring[j],
          );
          if (j === 4 && i % 2 === 0 && nodes.length > 30) {
            const tip: Point = [x + 0.054, y + h + 0.11 + r * 0.19, z - 0.086];
            m.face(gold, prev[j], ring[j], tip);
            m.face(blue, prev[j - 1], ring[j + 1], tip);
          }
        }
      prev = ring;
    }
  }
  m.using(Surface.Metal, () => {
    spine(
      [
        [-1.9, 0.83, 0.96, 0.018, 0.012],
        [-1.08, 0.92, 1.55, 0.1, 0.09],
        [0.18, 0.9, 1.8, 0.17, 0.14],
        [1.4, 0.94, 1.26, 0.24, 0.2],
        [1.85, 1.04, 0.31, 0.32, 0.29],
        [1.59, 1.12, -0.72, 0.42, 0.36],
        [0.9, 1.36, -0.74, 0.57, 0.54],
        [0.2, 1.42, -0.18, 0.77, 0.75],
        [-0.61, 1.57, 0.35, 0.64, 0.74],
        [-0.96, 1.78, 0.51, 0.52, 0.51],
        [-1.27, 2.23, 0.62, 0.41, 0.39],
        [-1.34, 2.78, 0.83, 0.31, 0.35],
        [-1.41, 3.03, 1, 0.29, 0.31],
      ],
      indigo,
    );
    for (let i = 0; i < 6; i++)
      drum(
        -1.18 - i * 0.044,
        2.18 + i * 0.13,
        0.63 + i * 0.052,
        0.425 - i * 0.018,
        0.073,
        i === 1 || i === 4 ? gold : blue,
        14,
      );
    for (const side of [-1, 1]) {
      const wing: Point = [-0.45, 1.95, -0.1 + side * 0.38];
      const elbow: Point = [0.1, 3.56, side * 1.13 - 0.3];
      const ribs: Point[] = [
        [1.54, 2.95, side * 1.4 - 0.54],
        [1.91, 2.41, side * 1.21 - 0.52],
        [1.91, 1.92, side * 0.94 - 0.6],
        [1.49, 1.46, side * 0.66 - 0.53],
        [1.05, 1.36, side * 0.37 - 0.36],
        wing,
      ];
      for (let j = 1; j < ribs.length; j++) {
        const a = ribs[j - 1],
          b = ribs[j];
        const notch: Point = [
          (a[0] + b[0]) * 0.43,
          (a[1] + b[1]) * 0.5 + 0.127,
          (a[2] + b[2]) * 0.48,
        ];
        const ridge: Point = [
          (elbow[0] + notch[0]) * 0.5,
          (elbow[1] + notch[1]) * 0.5 + 0.087,
          (elbow[2] + notch[2]) * 0.5 + side * 0.12,
        ];
        m.face(0x305ca2, elbow, a, ridge);
        m.face(0x4f89b1, ridge, a, notch);
        m.face(0x295486, elbow, ridge, b);
        m.face(indigo, ridge, notch, b);
        beam(a, notch, 0.014, gold);
        beam(notch, b, 0.014, gold);
        beam(elbow, a, 0.034, light);
      }
      beam(wing, elbow, 0.078, indigo);
      beam(elbow, [0.23, 3.57, side * 1.03 - 0.32], 0.044, ivory);
      beam(wing, [-0.51, 1.04, side * 0.63 + 0.2], 0.16, blue);
      beam(
        [-0.51, 1.04, side * 0.63 + 0.2],
        [-1.02, 0.81, side * 0.64 + 0.56],
        0.127,
        indigo,
      );
      for (let j = 0; j < 3; j++)
        beam(
          [-1.03, 0.81, side * 0.64 + 0.5 + j * 0.1],
          [-1.23, 0.73, side * 0.64 + 0.62 + j * 0.12],
          0.035,
          gold,
        );
    }
    m.at(-1.38, 3.07, 0.98, -0.36, 1.08, () => {
      spine(
        [
          [0.43, 0, 0, 0.08, 0.08],
          [0.18, 0.12, 0, 0.44, 0.43],
          [-0.24, 0.1, 0, 0.43, 0.33],
          [-0.59, -0.01, 0, 0.28, 0.18],
          [-0.91, -0.08, 0, 0.26, 0.14],
          [-1, -0.12, 0, 0.027, 0.03],
        ],
        blue,
      );
      for (const s of [-1, 1]) {
        beam([0.03, 0.39, s * 0.25], [0.45, 0.76, s * 0.44], 0.075, gold);
        beam([0.45, 0.76, s * 0.44], [0.79, 1.02, s * 0.51], 0.036, ivory);
        for (let j = 0; j < 4; j++)
          m.face(
            indigo,
            [0.05, 0.39 - j * 0.19, s * 0.32],
            [0.62, 0.65 - j * 0.22, s * 0.77],
            [0.03, 0.15 - j * 0.19, s * 0.38],
          );
        drum(-0.81, 0.054, s * 0.155, 0.052, 0.024, 0x19203a, 8);
        for (let j = 0; j < 4; j++)
          m.face(
            gold,
            [-0.12, 0.32 - j * 0.116, s * 0.397],
            [0.43, 0.54 - j * 0.13, s * 0.55],
            [0.01, 0.19 - j * 0.11, s * 0.39],
          );
        beam([-0.57, 0.23, s * 0.32], [0.09, 0.43, s * 0.46], 0.047, gold);
        m.using(Surface.Lamp, () =>
          drum(-0.37, 0.12, s * 0.406, 0.078, 0.116, 0xffbd2d),
        );
        drum(-0.38, 0.128, s * 0.468, 0.022, 0.095, 0x211425, 6);
        beam(
          [-0.94, -0.126, s * 0.24],
          [-0.45, -0.08, s * 0.325],
          0.017,
          0x19233c,
        );
      }
    });
  });
}

// The chart faces the rider at the edge of the same parapet. A map of
// the playable coastline is stretched between two brass-capped rollers.
export function flightTable(m: Model) {
  const oak = 0x733d24,
    brass = 0xf9bb50,
    leather = 0x9d502c;
  m.using(Surface.Stone, () => {
    m.drum(0, -0.66, 0, 1.84, 1.13, 0xaf8060, 10, 1.69);
    m.drum(0, 0.47, 0, 1.79, 0.14, 0xffdfb1, 10);
  });
  for (const x of [-1.1, 1.1])
    for (const z of [-0.55, 0.55]) {
      m.box(x, 0.61, z, 0.19, 1 - z * 0.37, 0.19, oak);
      m.box(x - 0.04, 0.68, z - 0.02, 0.27, 0.14, 0.23, brass);
    }
  m.box(0, 1.12, 0, 2.81, 0.14, 1.68, oak);
  m.box(0, 0.73, 0.67, 2.21, 0.45, 0.16, leather);
  m.panel(0, 0.73, 0.76, 2.17, 0.44, Surface.Atlas);
  m.using(Surface.Chart, () =>
    m.face(
      0xffffff,
      [-1.35, 1.29, 0.87],
      [1.35, 1.29, 0.87],
      [1.35, 2.12, -0.87],
      [-1.35, 2.12, -0.87],
    ),
  );
  for (const s of [-1, 1]) {
    m.beam([s * 1.36, 1.28, 0.96], [s * 1.36, 2.14, -0.96], 0.081, oak);
    for (const z of [-1, 1])
      m.drum(s * 1.36, 1.59 - z * 0.45, z, 0.127, 0.21, brass, 8);
  }
  m.beam([-1.4, 2.12, -0.88], [1.4, 2.12, -0.88], 0.072, brass);
  // Star sighting instrument beside the chart.
  m.drum(1.27, 1.98, -0.91, 0.068, 0.61, brass, 10);
  for (let k = 0; k < 3; k++)
    m.at(1.27, 2.76, -0.91, k * 0.94, 1, () => {
      const point = (j: number): Point => [
        0.398 * Math.cos((j * tau) / 24),
        0.398 * Math.sin((j * tau) / 24),
        0,
      ];
      for (let j = 0; j < 24; j++) m.beam(point(j), point(j + 1), 0.022, brass);
    });
  m.drum(1.27, 2.68, -0.91, 0.098, 0.16, brass);
}
