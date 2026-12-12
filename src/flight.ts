import { date, goats, grounded, rations, type Game } from "./game";
import { cream, gold, Paint } from "./paint";
import { delayed, duration } from "./weather";

// The shoulder leads the stroke. The wrist and flexible wing fingers lag behind it.
function wing(c: CanvasRenderingContext2D, t: number, side: number) {
  c.save();
  c.scale(side, 1);
  const beat = Math.sin(t),
    flex = Math.sin(t - 0.75);
  const ex = 47 - 4 * beat,
    ey = 5 - 19 * beat;
  const wx = 94 - 12 * beat * beat,
    wy = -30 - 31 * beat;
  const tx = 181 - 19 * flex * flex,
    ty = -12 - 61 * flex;
  const spars = [
    [tx, ty],
    [tx * 0.9, ty * 0.77 + 50],
    [tx * 0.74, ty * 0.58 + 69],
    [tx * 0.56, ty * 0.4 + 77],
    [tx * 0.35, ty * 0.2 + 69],
    [20, 48],
  ];
  const leading = `M10 -8 Q31 ${ey - 13} ${ex} ${ey} Q${ex + 16} ${wy - 9} ${wx} ${wy} Q${wx + 42} ${wy - 2} ${tx} ${ty}`;
  const skin = c.createLinearGradient(wx, wy, wx + 5, 66);
  skin.addColorStop(0, "#101631");
  skin.addColorStop(0.25, "#283e70");
  skin.addColorStop(0.7, "#555083");
  skin.addColorStop(1, "#be734f");
  const sheet = new Path2D(leading);
  spars.slice(1).forEach(([x, y], i) => {
    const [ax, ay] = spars[i];
    sheet.quadraticCurveTo((x + ax) / 2 - 4, (y + ay) / 2 - 22, x, y);
  });
  sheet.lineTo(9, 36);
  sheet.closePath();
  c.fillStyle = skin;
  c.strokeStyle = "#161624";
  c.lineWidth = 2;
  c.fill(sheet);
  c.stroke(sheet);
  c.save();
  c.clip(sheet);
  for (let i = 1; i < spars.length; i++) {
    const [x, y] = spars[i],
      [ax, ay] = spars[i - 1];
    const shade = c.createLinearGradient(ax, ay, x, y);
    shade.addColorStop(0, "#060820aa");
    shade.addColorStop(0.52, "#f7a8802b");
    shade.addColorStop(1, "#0a092071");
    const section = new Path2D(`M${wx} ${wy} L${ax} ${ay} L${x} ${y} Z`);
    c.fillStyle = shade;
    c.fill(section);
    for (let j = 1; j < 9; j++) {
      c.strokeStyle = j % 2 ? "#f8ac6a25" : "#15122a33";
      c.lineWidth = 0.65;
      c.beginPath();
      c.moveTo(wx, wy);
      c.quadraticCurveTo(
        (wx + ax) / 2,
        (wy + ay) / 2,
        ax + ((x - ax) * j) / 9,
        ay + ((y - ay) * j) / 9,
      );
      c.stroke();
    }
    const bone = new Path2D(
      `M${wx} ${wy} Q${(wx + x) / 2 + 7} ${(wy + y) / 2 - 6} ${x} ${y}`,
    );
    c.strokeStyle = "#101633";
    c.lineWidth = 3;
    c.stroke(bone);
    c.strokeStyle = "#cf9867";
    c.lineWidth = 0.7;
    c.stroke(bone);
  }
  c.restore();
  const arm = new Path2D(leading);
  c.strokeStyle = "#10192e";
  c.lineWidth = 6;
  c.stroke(arm);
  c.strokeStyle = "#56678e";
  c.lineWidth = 3;
  c.stroke(arm);
  c.translate(0, -2);
  c.strokeStyle = "#ffcb7f";
  c.lineWidth = 1.6;
  c.stroke(arm);
  c.fillStyle = "#ffda9a";
  c.fill(new Path2D(`M${wx - 6} ${wy} l10 -11 -3 12 Z`));
  c.restore();
}

const body = new Path2D(
  "M-5 -54 Q-4 -32 -16 -13 C-28 -1 -11 37 -6 49 L6 49 C11 37 28 -1 16 -13 Q4 -32 5 -54 Z",
);
const horns = new Path2D(
  "M-7 -52 L-16 -38 L-9 -57 L-6 -63 L6 -63 L9 -57 L16 -38 L7 -52 L4 -43 L-4 -43 Z",
);
function asha(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seconds: number,
) {
  c.save();
  c.translate(x, y + Math.sin(seconds * 3 - 0.8) * 4);
  c.scale(scale, scale);
  c.rotate(0.08 * Math.sin(seconds * 1.25) - 0.1);
  c.lineJoin = "round";
  c.lineCap = "round";
  let prev = 0;
  for (let j = 0; j < 32; j++) {
    const next = (j + 1) * 0.8 * Math.sin(seconds * 2 - j * 0.11);
    const sy = 36 + j * 3;
    c.beginPath();
    c.moveTo(prev, sy);
    c.lineTo(next, sy + 3);
    c.strokeStyle = "#112144";
    c.lineWidth = 16 - j * 0.45;
    c.stroke();
    c.strokeStyle = j % 4 ? "#596095" : "#da9854";
    c.lineWidth = 6 - j * 0.16;
    c.stroke();
    prev = next;
  }
  for (const side of [-1, 1]) {
    wing(c, seconds * 3.25 + 0.4, side);
    c.save();
    c.scale(side, 1);
    c.fillStyle = "#172343";
    c.strokeStyle = "#c7854e";
    c.lineWidth = 1;
    const legs = new Path2D(
      "M8 13 Q26 12 22 39 L29 57 L22 53 L19 58 L15 45 L10 37 Z",
    );
    c.fill(legs);
    c.stroke(legs);
    c.restore();
  }
  const hide = c.createLinearGradient(-16, 0, 16, 0);
  for (const [k, col] of [
    "#edb276",
    "#344d7e",
    "#182849",
    "#090e21",
    "#886455",
  ].entries())
    hide.addColorStop(k / 4, col);
  c.fillStyle = hide;
  c.strokeStyle = "#101a31";
  c.lineWidth = 1.8;
  c.fill(body);
  c.stroke(body);
  c.fill(horns);
  c.strokeStyle = "#f1ba73";
  c.lineWidth = 1;
  c.stroke(horns);
  for (let j = -44; j < 38; j += 5) {
    c.fillStyle = "#6583a5";
    c.fill(new Path2D(`M-5 ${j} l5 3 5 -3 -5 6 Z`));
    c.fillStyle = "#f1b267";
    c.fill(new Path2D(`M-2 ${j} l4 0 -2 6 Z`));
  }
  const saddle = new Path2D("M-16 -9 L16 -9 L12 20 L0 27 L-12 20 Z");
  c.fillStyle = "#742e2e";
  c.strokeStyle = "#eeb466";
  c.lineWidth = 2;
  c.fill(saddle);
  c.stroke(saddle);
  for (const side of [-1, 1]) {
    c.fillStyle = "#9b5231";
    c.fillRect(side * 17 - 5, 0, 10, 15);
    c.strokeRect(side * 17 - 5, 0, 10, 15);
  }
  c.lineWidth = 1;
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.strokeStyle = "#321827";
    c.stroke(new Path2D("M8 -52 Q19 -31 9 2 M17 0 V15 M12 8 H22"));
    c.fillStyle = "#dc9e51";
    c.fill(
      new Path2D("M18 6 h-2 v4 h2 Z M7 13 L8 19 L3 20 Z M5 -48 l4 -7 2 1 Z"),
    );
    c.strokeStyle = "#deab63";
    c.stroke(
      new Path2D(
        "M3 -61 L4 -53 L0 -49 M3 4 L9 -2 L10 8 L6 13 M12 -5 L9 15 L0 22",
      ),
    );
    c.restore();
  }
  c.fillStyle = "#1b2a4b";
  c.strokeStyle = "#da9744";
  const coat = new Path2D("M-7 -6 Q0 -13 7 -6 L5 4 L8 13 L0 10 L-8 13 L-5 4 Z");
  c.fill(coat);
  c.stroke(coat);
  c.fillStyle = "#d0a168";
  c.fillRect(-5, 4, 10, 1.5);
  c.fillStyle = "#171422";
  c.beginPath();
  c.ellipse(0, -10, 5.7, 5, 0, 0, 2 * Math.PI);
  c.fill();
  c.stroke();
  c.fillStyle = "#c35f39";
  c.fill(new Path2D("M-3 -6 L2 -6 Q-2 2 -12 8 L-10 4 Z"));
  c.restore();
}

export function flightView(
  p: Paint,
  g: Game,
  sky: HTMLImageElement,
  seconds: number,
  progress: number,
  paused: boolean,
  toggle: () => void,
  step: () => void,
) {
  const f = g.flight!;
  const { c, w, h } = p,
    mid = w / 2,
    short = h < 530;
  const landed = grounded(g),
    storm = f.flown === f.stormAt,
    days = duration(f);
  c.fillStyle = "#29465e";
  c.fillRect(0, 0, w, h);
  if (sky.naturalWidth) {
    const scale = Math.max(w / sky.naturalWidth, h / sky.naturalHeight);
    const width = sky.naturalWidth * scale,
      height = sky.naturalHeight * scale;
    c.drawImage(
      sky,
      (w - width) * (landed ? 0.92 : 0.47),
      (h - height) * 0.28,
      width,
      height,
    );
  }
  if (storm || landed) {
    c.fillStyle = landed ? "#16201761" : "#0c214799";
    c.fillRect(0, 0, w, h);
  }
  const t = g.still ? 0 : seconds;
  const skyTop = short ? 62 : 130,
    skyHeight = h - skyTop - (short ? 132 : 242);
  const scale = Math.min(w / 410, skyHeight / 260);
  if (!landed)
    asha(
      c,
      mid + w * 0.023 * Math.sin(t * 0.72),
      skyTop + skyHeight * 0.48 - 12 * scale,
      scale,
      t,
    );
  // Near rain travels faster than distant mist, along the wind.
  if (storm || !landed) {
    c.save();
    const count = storm ? 325 : 45;
    for (let i = 0; i < count; i++) {
      const speed = 0.45 + (i % 8) * 0.12;
      const y =
        ((i * 117.22 + t * (storm ? 610 : 118) * speed) % (h + 65)) - 35;
      const x = ((i * 391.34 + y * 0.2) % (w + 45)) - 24;
      p.line(
        x,
        y,
        x + speed * 4,
        y + speed * (storm ? 28 : 12),
        storm ? "#dde8ff61" : "#fff9cd45",
        speed,
      );
    }
    c.restore();
  }
  const shade = c.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, "#071020fa");
  shade.addColorStop(0.34, "#07102000");
  shade.addColorStop(0.53, "#07102000");
  shade.addColorStop(0.83, "#071020eb");
  shade.addColorStop(1, "#060c18");
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  p.small(date(g), mid, short ? 18 : 36, 13, gold);
  p.text(
    f.from + "  →  " + f.to,
    mid,
    short ? 45 : 76,
    short ? 24 : w < 450 ? 32 : 40,
  );
  if (!short)
    p.text(
      f.season + "   ·   " + f.wind,
      mid,
      113,
      17,
      cream,
      "center",
      "Assistant",
    );
  const span = Math.min(w - 42, 540),
    left = mid - span / 2,
    right = mid + span / 2;
  const y = h - (short ? 76 : 124);
  const heading = landed
    ? "Forced landing"
    : storm
      ? "Storm diversion"
      : delayed(f)
        ? "Beyond the storm"
        : "Above the coast";
  if (!short) p.text(heading, mid, y - 91, 29, cream);
  const status = landed
    ? !g.cargo[rations] && !g.cargo[goats]
      ? "Both stores empty"
      : !g.cargo[rations]
        ? "Crew rations depleted"
        : "Asha needs a goat"
    : storm
      ? short
        ? "Storm diversion · +1 day"
        : "One extra day of flight · Day " + (f.flown + 1) + " of " + days
      : "Flight day " +
        (f.flown + 1) +
        " of " +
        days +
        (delayed(f) ? "   ·   Delayed" : "");
  p.text(
    status,
    mid,
    y - (short ? 40 : 54),
    short ? 16 : 18,
    storm || landed ? "#ffc58b" : cream,
    "center",
    "Assistant",
  );
  const pos = left + (span * (f.flown + progress)) / days;
  p.line(left, y - 15, right, y - 15, "#ffe4b16e", 2);
  p.line(left, y - 15, pos, y - 15, gold, 3);
  for (let j = 0; j <= days; j++)
    p.diamond(left + (span * j) / days, y - 15, 7, j <= f.flown ? gold : cream);
  p.ring(pos, y - 15, 6, gold, cream);
  const sy = y + (short ? 2 : 20);
  for (const [j, i] of [rations, goats].entries()) {
    const x = mid + (j ? 18 : -121);
    p.icon(j ? "Goats" : "Rations", x, sy, 18);
    p.text(
      (j ? "Goats  " : "Rations  ") + g.cargo[i],
      x + 16,
      sy + 1,
      short ? 16 : 19,
      g.cargo[i] ? cream : "#ffbaa1",
      "left",
    );
  }
  const by = h - (short ? 54 : 78);
  if (landed)
    p.button(
      "Forage  ·  1 day ashore",
      left,
      by,
      span,
      46,
      step,
      true,
      "Forage",
    );
  else {
    p.button(paused ? "Resume" : "Pause", left, by, span * 0.4, 46, toggle);
    p.button(
      f.flown + 1 === days ? "Arrive" : "Next day",
      left + span * 0.4 + 9,
      by,
      span * 0.6 - 9,
      46,
      step,
      true,
      "Fly " + f.flown,
    );
  }
}
