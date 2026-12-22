import land from "./land.txt?raw";
import { type Paint } from "./paint";

const coast = new Path2D(land);
const blue = "#193852",
  iron = "#513423",
  red = "#96351d",
  leaf = "#eac16c";
export type Engravings = { title: HTMLImageElement; figures: HTMLImageElement };
type Projection = {
  x: (lng: number) => number;
  y: (lat: number) => number;
  s: number;
};

// Generalised courses of the Narmada, Tapti, Godavari, Krishna and Kaveri.
// Coordinates, coast, port locations and graticule all use the same projection.
const rivers = new Path2D(`
M81.76 22.67 Q80.4 23.15 79.89 23.11 T78.3 22.8 L77.7 22.75 76.9 22.43 76.1 22.21 75.6 22.15 74.75 21.8 74.1 21.9 73.7 21.85 73 21.68 72.52 21.62
M78.37 21.78 Q77 21.6 76.25 21.25 T74.82 21.16 L74.31 21.41 73.67 21.28 73.1 21.29 72.6 21.04
M73.53 19.93 L73.8 19.98 74.3 19.86 74.7 19.78 75.32 19.45 76.3 19.08 77.3 19.15 78.34 18.96 79.14 18.81 79.91 18.8 80.29 18.45 80.34 18.04 80.87 17.68 81.3 17.56 81.62 17.23 81.78 16.94 82.31 16.73 M81.78 16.94 L81.82 16.62 81.71 16.21
M73.65 17.92 Q74.23 17.78 74.18 17.45 T74.56 16.85 L74.8 16.62 75.3 16.48 75.66 16.32 76.27 16.28 76.8 16.42 77.54 16.4 77.8 16.02 78.38 16.08 78.93 16.2 79.23 16.58 79.55 16.59 79.9 16.77 80.65 16.51 80.88 16.21 80.94 15.69
M75.49 12.38 Q76 12.54 76.6 12.43 L77.12 12.29 77.47 12.07 77.75 11.77 77.69 11.33 78.15 11.03 78.68 10.87 79.12 10.8 79.94 11.1 M78.68 10.87 L79.19 11.09 79.88 11.37
`);

export function geography(
  p: Paint,
  wash: HTMLImageElement,
  { x, y, s }: Projection,
) {
  const { c, w, h } = p;
  function paper(earth: boolean) {
    const half = wash.naturalHeight / 2;
    if (!half) {
      c.fillStyle = earth ? "#f0d9a6" : "#b9d3c3";
      c.fillRect(0, 0, w, h);
      return;
    }
    const scale = Math.max(w / wash.naturalWidth, h / (half * 0.94)),
      sw = w / scale,
      sh = h / scale;
    c.drawImage(
      wash,
      (wash.naturalWidth - sw) / 2,
      (earth ? half : 0) + (half - sh) / 2,
      sw,
      sh,
      0,
      0,
      w,
      h,
    );
  }
  paper(false);
  c.save();
  const page = c.getTransform();
  c.translate(x(0), y(0));
  c.scale(s, -s);
  c.lineJoin = "round";
  // Parallel soundings and the narrow hand-coloured edge of the engraved plate.
  function stroke(width: number, color: string, path = coast) {
    c.lineWidth = width / s;
    c.strokeStyle = color;
    c.stroke(path);
  }
  for (const radius of [24, 18, 12, 7]) {
    stroke(radius, "#3659617d");
    stroke(radius - 1.4, "#d4e7d4");
  }
  stroke(5, "#39777d");
  c.save();
  c.clip(coast);
  c.save();
  c.setTransform(page);
  paper(true);
  c.restore();
  stroke(10, "#c474294f");
  stroke(4.5, "#ba5a27b5");
  stroke(1.9, "#f9e5b3", rivers);
  stroke(0.85, "#3b696c", rivers);
  c.restore();
  stroke(1.25, iron);
  c.restore();
  // The source plate is finite. Veil the cut edges on very wide screens.
  if (x(52) > -16 || x(103) < w + 16) {
    const edges = c.createLinearGradient(x(52.8), 0, x(102), 0);
    edges.addColorStop(0, "#e2d2a9");
    edges.addColorStop(0.17, "#e2d2a900");
    edges.addColorStop(0.83, "#e2d2a900");
    edges.addColorStop(1, "#e2d2a9");
    c.fillStyle = edges;
    c.fillRect(0, 0, w, h);
  }
  const patina = c.createRadialGradient(
    w / 2,
    h / 2,
    0,
    w / 2,
    h / 2,
    Math.hypot(w, h) * 0.52,
  );
  patina.addColorStop(0, "#ffffff00");
  patina.addColorStop(0.77, "#e3a15a0d");
  patina.addColorStop(1, "#8c522f59");
  c.fillStyle = patina;
  c.fillRect(0, 0, w, h);
}

function graticule(p: Paint, { x, y, s }: Projection) {
  const { w, h, c } = p;
  const grid = "#3c291c39",
    line = "#63462f",
    step = s < 19 ? 5 : 2;
  // Tick marks follow whole degrees even when the selected route resizes the plate.
  for (let i = -90; i <= 180; i++) {
    const a = x(i),
      b = y(i),
      length = i % 5 ? 4 : 7;
    if (a > 12 && a < w - 12) {
      if (i % step === 0) p.line(a, 11, a, h - 11, grid, 0.75);
      for (const yy of [11, h - 11]) {
        p.line(a, yy, a, yy < 12 ? yy + length : yy - length, line);
        if (i % 2 === 0)
          p.line(
            a,
            yy < 12 ? yy + 2 : yy - 2,
            Math.min(w - 11, a + s),
            yy < 12 ? yy + 2 : yy - 2,
            line,
            3,
          );
      }
      if (i % 5 === 0 && s >= 17 && a > 92 && a < w - 92)
        p.text(i + "°", a, 26, 12, iron);
    }
    if (b > 12 && b < h - 12) {
      if (i % step === 0) p.line(11, b, w - 11, b, grid, 0.75);
      for (const xx of [11, w - 11]) {
        p.line(xx, b, xx < 12 ? xx + length : xx - length, b, line);
        if (i % 2 === 0)
          p.line(
            xx < 12 ? xx + 2 : xx - 2,
            b,
            xx < 12 ? xx + 2 : xx - 2,
            Math.max(11, b - s),
            line,
            3,
          );
        if (i % 5 === 0 && b > 88 && b < h - 88 && w >= 490)
          p.text(Math.abs(i) + "°", xx < 12 ? 29 : w - 29, b, 12, iron);
      }
    }
  }
  c.strokeStyle = blue;
  c.lineWidth = 8;
  c.strokeRect(4, 4, w - 8, h - 8);
  for (const [d, color] of [
    [3, leaf],
    [7, leaf],
    [10, iron],
    [16, iron],
    [18, "#63462f80"],
  ] as const) {
    c.strokeStyle = color;
    c.lineWidth = 1;
    c.strokeRect(d, d, w - 2 * d, h - 2 * d);
  }
}

export function ornament(
  p: Paint,
  proj: Projection,
  art: Engravings,
  caption: string,
  bar: number,
) {
  const { x, y, s } = proj,
    { c, w, h } = p,
    short = h < 510;
  const side = w > h * 1.3 && w >= 600;
  const { title, figures } = art;
  const compassX = side ? w * 0.15 : Math.min(w * 0.205, x(72) - 18);
  const compassY = side ? Math.min(h * 0.55, h - bar - 0.12 * h) : y(10.0);
  const diameter = side
    ? Math.min(h * 0.244, w * 0.16)
    : Math.min(w * 0.26, s * 4.25);
  const figure = (
    col: number,
    row: number,
    cx: number,
    cy: number,
    size: number,
  ) => {
    if (!figures.naturalWidth) return;
    const sw = figures.naturalWidth / 2,
      sh = figures.naturalHeight / 2;
    c.drawImage(
      figures,
      col * sw,
      row * sh,
      sw,
      sh,
      cx - size / 2,
      cy - size / 2,
      size,
      size,
    );
  };
  c.save();
  // Thirty-two bearings radiate from the wind rose.
  const radius = Math.hypot(w, h);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 16,
      dx = Math.cos(a) * radius,
      dy = Math.sin(a) * radius;
    p.line(
      compassX - dx,
      compassY - dy,
      compassX + dx,
      compassY + dy,
      i % 4 === 0 ? "#92361e66" : i % 2 === 0 ? "#1e534b61" : "#67432f4d",
      i % 4 === 0 ? 0.9 : 0.55,
    );
  }
  graticule(p, proj);
  const corners = Math.min(short ? 58 : 114, w * 0.16, h * 0.16);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      c.save();
      c.translate(a === 1 ? 0 : w, b === 1 ? 0 : h);
      c.scale(a, b);
      figure(1, 1, corners * 0.5, corners * 0.5, corners);
      c.restore();
    }
  if (figures.naturalWidth)
    figure(
      0,
      0,
      compassX + 0.009 * diameter,
      compassY - 0.012 * diameter,
      diameter,
    );
  else p.icon("compass", compassX, compassY, diameter * 0.8, blue);
  if (side) {
    figure(0, 1, w * 0.83, h * 0.29, Math.min(w * 0.19, h * 0.32));
    const ship = Math.min(w * 0.155, h * 0.25);
    const shipY = Math.min(h * 0.7, h - bar - ship * 0.44);
    if (shipY > h * 0.45) figure(1, 0, w * 0.845, shipY, ship);
  } else if (!short) {
    const ship = Math.min(s * 3.7, w * 0.22);
    const shipY = Math.min(y(5.7), h - bar - ship * 0.47);
    if (shipY - compassY > (ship + diameter) * 0.44)
      figure(1, 0, x(71.45), shipY, ship);
    if (w > 560) figure(0, 1, w * 0.862, y(12.7), Math.min(w * 0.165, s * 4.8));
  }
  const word = (
    name: string,
    cx: number,
    cy: number,
    size: number,
    max: number,
    angle: number,
    water = false,
  ) => {
    if (
      cx - max / 2 < 19 ||
      cx + max / 2 > w - 19 ||
      cy < h * 0.075 ||
      cy > h - 56
    )
      return;
    c.save();
    c.translate(cx, cy);
    c.rotate(angle);
    c.shadowColor = "#ffefc9";
    c.shadowBlur = 3;
    p.text(
      name,
      0,
      0,
      size,
      water ? blue : iron,
      "center",
      water ? "EB Garamond" : "Cinzel",
      water ? 1 : 2,
      water ? "italic" : 500,
      max,
    );
    c.restore();
  };
  if (!short) {
    if (side) {
      const space = x(74) - compassX - diameter * 0.5;
      word(
        "Arabian Sea",
        compassX + diameter * 0.5 + space * 0.45,
        y(11.7),
        Math.min(25, space * 0.15),
        Math.min(158, space * 0.8),
        -0.18,
        true,
      );
      word("Bay of Bengal", w * 0.823, h * 0.5, 23, 180, 0.11, true);
    } else {
      word(
        "Arabian Sea",
        compassX + 15,
        compassY - diameter * 0.64 - 8,
        Math.min(21, w * 0.043),
        Math.min(125, w * 0.31),
        -0.16,
        true,
      );
      if (w >= 670 && x(81.8) < w * 0.73)
        word("Bay of Bengal", w * 0.84, y(9.1), 18, 140, 0.14, true);
    }
    if (s > 17) {
      word(
        "Ceylon",
        x(81.14),
        y(5.27),
        Math.min(14, s * 0.5),
        Math.min(85, s * 3),
        0.06,
      );
      word("Malabar", x(75.28), y(10.6), Math.min(13, s * 0.47), s * 3.4, 1.13);
      if (w >= 695 && x(81.26) + 55 < w * 0.77)
        word("Coromandel", x(81.26), y(13.6), 13, 113, -1.27);
      if (w > 655 && s > 26)
        word("India", x(81.05), y(18.4), Math.min(28, s * 0.84), 123, -0.04);
      else if (y(21.45) > 150)
        word("India", x(78.32), y(21.45), 20, 100, -0.04);
      if (s >= 23)
        word(
          "Mysore",
          x(77.93),
          y(12.4),
          Math.min(14, s * 0.46),
          s * 2.9,
          -0.09,
        );
      if (s >= 28 && y(21.9) > 58 && side)
        word("Nerbudda R.", x(77.65), y(22.12), 13, 94, 0.11, true);
    }
  }
  // One degree of latitude spans sixty nautical miles.
  if (side && s >= 22 && w > 990) {
    const left = compassX - 2 * s,
      bottom = h - bar - 40;
    p.text(
      "Sea Miles",
      compassX,
      bottom - 19,
      17,
      iron,
      "center",
      "EB Garamond",
      0.6,
      "italic",
    );
    for (let i = 0; i <= 4; i++) {
      const sx = left + i * s;
      if (i < 4) p.frame(sx, bottom, s, 5, i % 2 ? "#fdf1c8" : iron, iron, 0);
      p.line(sx, bottom - 3, sx, bottom + 8, iron);
      if (i % 2 === 0) p.text(String(i * 60), sx, bottom + 17, 13, iron);
    }
  }
  const tw = side
    ? Math.min(w * 0.32, h * 0.59, 480)
    : Math.min(w * 0.77, (y(19.08) - 36) * 2.68, 440);
  const th = tw * 0.355;
  const tx = side ? tw * 0.5 + Math.max(29, w * 0.05) : w / 2,
    ty = side ? th / 2 + 32 : th / 2 + 13;
  if (!side && (tw < 192 || short)) {
    p.frame(w / 2 - 110, 14, 220, short ? 38 : 62, "#f6e5be", iron, 9);
    p.text(
      "Trade Atlas",
      w / 2,
      short ? 34 : 42,
      short ? 22 : 28,
      blue,
      "center",
      "Cinzel",
      1,
      500,
    );
    if (!short) p.text(caption, w / 2, 66, 16, red);
  } else {
    if (title.naturalWidth)
      c.drawImage(title, tx - tw / 2, ty - th / 2, tw, th);
    else
      p.frame(tx - tw * 0.31, ty - 32, tw * 0.62, 64, "#fae7bd", "#764321", 9);
    p.text(
      "Trade Atlas",
      tx,
      ty - th * 0.051,
      tw * 0.067,
      blue,
      "center",
      "Cinzel",
      0.6,
      600,
      tw * 0.48,
    );
    p.text(
      caption,
      tx,
      ty + th * 0.119,
      Math.min(18, tw * 0.048),
      red,
      "center",
      "EB Garamond",
      0,
      500,
      tw * 0.46,
    );
  }
  c.restore();
}
