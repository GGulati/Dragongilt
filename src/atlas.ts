import land from "./land.txt?raw";
import { Paint, cream, gold, ink } from "./paint";
import { ports, route, forage, type Game, type Port } from "./game";
const coast = new Path2D(land);
const coords = {
  Bombay: [72.88, 19.08],
  Goa: [73.82, 15.49],
  Colombo: [79.86, 6.93],
};
export function atlas(
  p: Paint,
  g: Game,
  selected: Port | null,
  choose: (port: Port) => void,
  depart: (port: Port) => void,
  close: () => void,
  work: () => void,
) {
  const { c, w, h } = p;
  const short = h < 510,
    bar = short ? 72 : 120,
    top = short ? 46 : 82;
  const s = Math.min((h - bar - top) / 16.5, w / 15);
  const x = (lng: number) => w * 0.49 + (lng - 76) * s,
    y = (lat: number) => top + (h - bar - top) * 0.5 + (13 - lat) * s;
  const pos = (port: Port) => [x(coords[port][0]), y(coords[port][1])] as const;
  c.save();
  const sea = c.createRadialGradient(
    w / 2,
    h / 2,
    10,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.68,
  );
  sea.addColorStop(0, "#35636a");
  sea.addColorStop(1, "#0b1e30");
  c.fillStyle = sea;
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(x(0), y(0));
  c.scale(s, -s);
  for (const n of [16, 10, 5, 2]) {
    c.lineWidth = n / s;
    c.strokeStyle = "#c8ddb037";
    c.stroke(coast);
  }
  c.fillStyle = "#cdb784";
  c.fill(coast);
  c.strokeStyle = "#714624";
  c.lineWidth = 1.6 / s;
  c.stroke(coast);
  c.clip(coast);
  let seed = 117;
  function r() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let i = 0; i < 370; i++) {
    const a = 19 - r() * 11,
      b = 74 + (19 - a) * 0.35 + r() * 1.2,
      l = 0.08 + r() * 0.29;
    c.fillStyle = "#78552855";
    c.beginPath();
    c.moveTo(b - l, a);
    c.lineTo(b, a + l);
    c.lineTo(b + l, a);
    c.lineTo(b, a + l * 0.6);
    c.fill();
  }
  c.restore();
  for (let i = 54; i < 102; i += 2) p.line(x(i), 0, x(i), h, "#eee1b625");
  for (let i = -8; i < 32; i += 2) p.line(0, y(i), w, y(i), "#eee1b625");
  for (let i = 0; i < 14500; i++) {
    c.fillStyle = i % 2 ? "#64432318" : "#ffeeb718";
    c.fillRect(r() * w, r() * h, 1.7, 1.3);
  }
  p.text(
    "INDIA",
    x(79),
    y(17.6),
    Math.min(28, w * 0.045),
    "#6a492e",
    "center",
    "Cinzel",
    4,
  );
  if (!short)
    p.text(
      "Arabian Sea",
      x(71.8),
      y(10),
      Math.min(24, w * 0.042),
      "#f9e7cbaa",
      "center",
      "EB Garamond",
      1,
    );
  if (w > 640)
    p.icon("compass", w * 0.12, h * 0.47, Math.min(118, h * 0.21), "#dfca8aaf");
  if (selected) {
    const [a, b] = pos(g.port),
      [d, e] = pos(selected);
    c.strokeStyle = "#ffe19a";
    c.lineWidth = 2.5;
    c.setLineDash([6, 6]);
    c.beginPath();
    c.moveTo(a, b);
    c.quadraticCurveTo((a + d) / 2 - s * 1.6, (b + e) / 2, d, e);
    c.stroke();
    c.setLineDash([]);
  }
  for (const port of ports) {
    const [px, py] = pos(port);
    const current = port === g.port,
      on = port === selected;
    const xx = px > w * 0.58 ? px - 115 : px + 17;
    const hot = p.hit(port, Math.min(xx, px - 20), py - 21, 139, 42, () => {
      if (!current) choose(port);
    });
    if (on || current) p.ring(px, py, 15, cream, "#18223280");
    p.ring(px, py, 10, cream, current ? "#832d26" : on ? gold : ink);
    p.diamond(px, py, 7, on ? ink : cream);
    p.frame(xx, py - 15, 98, 30, hot || on ? "#65412a" : ink, gold, 4);
    p.text(port, xx + 49, py + 1, 18);
  }
  c.restore();
  p.frame(-2, -2, w + 4, top - 4, ink, gold, 0);
  p.text("Trade Atlas", w / 2, top / 2, short ? 25 : 34);
  p.icon("close", w - 30, top / 2 - 2, 23);
  p.hit("Back", w - 59, 0, 59, top, close);
  p.frame(-2, h - bar, w + 4, bar + 2, ink, gold, 0);
  if (!selected) {
    p.small("Current port · " + g.port, w / 2, h - bar / 2 - 14);
    p.text(
      "Select a destination on the map",
      w / 2,
      h - bar / 2 + 14,
      w < 580 ? 22 : 26,
    );
    return;
  }
  const { days, cost } = route(g, selected);
  const narrow = w < 580,
    left = narrow ? 18 : Math.max(25, w / 2 - 312);
  const details =
    days + " day" + (days === 1 ? "" : "s") + "  ·  £" + cost + " provisions";
  p.text(
    g.port + "  →  " + selected,
    left,
    h - bar + (narrow ? 26 : bar / 2 - 11),
    narrow ? 23 : 26,
    cream,
    "left",
  );
  p.text(
    details,
    left,
    h - bar + (narrow ? 52 : bar / 2 + 15),
    18,
    gold,
    "left",
  );
  const poor = g.cash < cost;
  p.button(
    poor ? "Work a day  +£12" : "Depart",
    narrow ? left : w - left - 172,
    h - (narrow ? 54 : bar / 2 + 22),
    narrow ? w - 2 * left : 172,
    44,
    poor
      ? () => {
          forage(g);
          work();
        }
      : () => depart(selected),
    true,
  );
}
