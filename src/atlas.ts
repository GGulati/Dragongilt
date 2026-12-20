import land from "./land.txt?raw";
import { questMarkers } from "./quests";
import { Paint, cream, gold, ink } from "./paint";
import {
  ports,
  route,
  rations,
  goats,
  money,
  roostWage,
  type Game,
  type Port,
} from "./game";
const coast = new Path2D(land);
const markers = [
  { kind: "story", icon: "dragon", color: gold, label: "Story quest" },
  { kind: "job", icon: "journal", color: "#a8e0c6", label: "Active job" },
] as const;
const coords = {
  Bombay: [72.88, 19.08],
  Goa: [73.82, 15.49],
  Colombo: [79.86, 6.93],
};
export function atlas(
  p: Paint,
  wash: HTMLImageElement,
  g: Game,
  selected: Port | null,
  choose: (port: Port) => void,
  depart: (port: Port) => void,
  close: () => void,
  buy: (port: Port) => void,
  work: (port: Port) => void,
  market: () => void,
) {
  const { w, h } = p;
  const short = h < 510,
    narrow = w < 580,
    bar = selected
      ? narrow
        ? short
          ? 166
          : 212
        : short
          ? 132
          : 158
      : narrow
        ? 148
        : short
          ? 89
          : 120,
    top = short ? 46 : 82;
  drawMap(p, wash, g.port, selected, top, bar, { game: g, choose });
  p.frame(-2, -2, w + 4, top - 4, ink, gold, 0);
  p.text("Trade Atlas", w / 2, top / 2, short ? 25 : 34);
  p.icon("close", w - 30, top / 2 - 2, 23);
  p.hit("Back", w - 59, 0, 59, top, close);
  p.frame(-2, h - bar, w + 4, bar + 2, ink, gold, 0);
  if (!selected) {
    p.text(
      "You’re in " + g.port + ".",
      w / 2,
      h - bar / 2 - 27,
      17,
      gold,
      "center",
      "Assistant",
    );
    p.text(
      "Select a destination on the map",
      w / 2,
      h - bar / 2,
      w < 580 ? 22 : 26,
    );
    markers.forEach(({ icon, color, label }, i) => {
      const x = w / 2 - 103 + i * 119;
      const y = h - bar / 2 + 28;
      p.icon(icon, x, y, 19, color);
      p.text(label, x + 15, y, 15, color, "left", "Assistant", 0, 600);
    });
    return;
  }
  const trip = route(g, selected);
  const { days, cost, space, crew, dragon, kg, wind } = trip;
  const left = narrow ? 16 : Math.max(14, w / 2 - 365);
  const bw = narrow ? w - 2 * left : Math.min(224, w * 0.33);
  const by = h - (narrow ? 56 : bar / 2 + 1);
  const bx = narrow ? left : w - left - bw;
  const tight = narrow && short;
  const y0 = h - bar + (tight ? 16 : 23);
  const col = narrow ? (w - left * 2) / 2 : (bx - left - 8) / 2;
  const end = left + col * 2 - 6;
  p.text(
    g.port + "  →  " + selected,
    left,
    y0,
    narrow ? 22 : 24,
    cream,
    "left",
    "EB Garamond",
    0,
    400,
    end - left - 76,
  );
  p.text(
    days + (days === 1 ? " day" : " days"),
    end,
    y0,
    18,
    gold,
    "right",
    "Assistant",
  );
  p.pair("Weather", wind, left, end, y0 + (tight ? 21 : 27));
  const sy = y0 + (tight ? 44 : 59);
  for (const [j, i] of [rations, goats].entries()) {
    const px = left + j * col + j * 10,
      ok = g.cargo[i] >= days;
    p.icon(i === rations ? "Rations" : "Goats", px + 9, sy, 18);
    p.text(
      i === rations ? "Crew" : "Asha",
      px + 22,
      sy,
      w < 360 ? 15 : 17,
      cream,
      "left",
    );
    p.text(
      g.cargo[i] + " / " + days + " days",
      left + (j + 1) * col - (j ? 6 : 14),
      sy,
      col < 165 ? 13 : 15,
      ok ? "#abe0bf" : "#ffb48f",
      "right",
      "Assistant",
    );
  }
  const needs = [];
  if (crew) needs.push(crew + " ration" + (crew === 1 ? "" : "s"));
  if (dragon) needs.push(dragon + " goat" + (dragon === 1 ? "" : "s"));
  const note = space
    ? "Free " + space + " kg in the hold"
    : trip.unavailable
      ? "Food is out of stock"
      : cost > g.cash
        ? "Short " + money(cost - g.cash)
        : cost
          ? "Need " + needs.join(" and ")
          : "Provisioned for the flight";
  const ny = sy + (tight ? 22 : short ? 25 : 30);
  if (cost && !space && !trip.unavailable && cost <= g.cash)
    p.pair(note, kg + " kg", left, end, ny, 15, cream, gold, 0.74);
  else
    p.text(
      note,
      left,
      ny,
      16,
      cost ? "#ffb48f" : "#abe0bf",
      "left",
      "Assistant",
    );
  if (!short)
    p.text(
      "One ration and one goat per flight day.",
      left,
      sy + 55,
      14,
      "#c5cfd5",
      "left",
      "Assistant",
      0,
      600,
      end - left,
    );
  let label = "Depart",
    price = "",
    act = () => depart(selected);
  if (space) {
    label = "Market";
    act = market;
  } else if (trip.unavailable || cost > g.cash) {
    label = "Work a day";
    price = "+" + money(roostWage);
    act = () => work(selected);
  } else if (cost) {
    label = "Buy missing food";
    price = money(cost);
    act = () => buy(selected);
  }
  p.button(price ? "" : label, bx, by, bw, 44, act, true, label);
  if (price)
    p.pair(label, price, bx + 14, bx + bw - 14, by + 22, 16, ink, ink, 0.65);
}

// Contract previews share the Atlas projection and coastline. Only the
// navigable Atlas supplies a destination picker and registers port hits.
export function drawMap(
  p: Paint,
  wash: HTMLImageElement,
  from: Port,
  selected: Port | null,
  top = 0,
  bar = 0,
  picker?: { game: Game; choose: (port: Port) => void },
) {
  const choose = picker?.choose;
  const { c, w, h } = p;
  const short = h < 510;
  const s = Math.min((h - bar - top) / 16.5, w / 15);
  const x = (lng: number) => w * 0.49 + (lng - 76) * s,
    y = (lat: number) => top + (h - bar - top) * 0.5 + (13 - lat) * s;
  const pos = (port: Port) => [x(coords[port][0]), y(coords[port][1])] as const;
  c.save();
  // Two washes share one sheet. Clip the ochre wash to the projected land
  // so the ink coastline always tracks the ports as the chart resizes.
  function paper(land: boolean) {
    const half = wash.naturalHeight / 2;
    if (half) {
      c.drawImage(
        wash,
        0,
        (land ? half : 0) + half * 0.04,
        wash.naturalWidth,
        half * 0.92,
        0,
        top - 8,
        w,
        h - bar - top + 10,
      );
    } else {
      c.fillStyle = land ? "#f2dea9" : "#93ccce";
      c.fillRect(0, 0, w, h);
    }
  }
  paper(false);
  if (!choose) {
    c.fillStyle = "#0557679c";
    c.fillRect(0, 0, w, h);
  }
  c.save();
  const page = c.getTransform();
  c.translate(x(0), y(0));
  c.scale(s, -s);
  for (const n of [18, 9, 4]) {
    c.lineWidth = n / s;
    c.strokeStyle = "#ffffed55";
    c.stroke(coast);
  }
  c.save();
  c.clip(coast);
  c.setTransform(page);
  paper(true);
  if (!choose) {
    c.fillStyle = "#e8bc70ac";
    c.fillRect(0, 0, w, h);
  }
  c.restore();
  c.strokeStyle = "#584338";
  c.lineWidth = 1.3 / s;
  c.stroke(coast);
  c.clip(coast);
  c.lineWidth = 7 / s;
  c.strokeStyle = "#bb702736";
  c.stroke(coast);
  let seed = 117;
  function r() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  // Draw the Western Ghats north to south, overlapping the shaded slopes.
  c.lineWidth = 0.8 / s;
  c.strokeStyle = "#504333aa";
  for (let i = 0; i < 128; i++) {
    const a = 20 - i * 0.091,
      b = 73.25 + (20 - a) * 0.34 + r() * 1.35,
      l = 0.15 + r() * 0.34;
    c.fillStyle = "#46786366";
    c.beginPath();
    c.moveTo(b - l, a);
    c.lineTo(b - l * 0.42, a + l * 0.28);
    c.lineTo(b, a + l);
    c.lineTo(b + l, a);
    c.stroke();
    c.lineTo(b + l * 0.23, a + l * 0.21);
    c.lineTo(b, a + l * 0.86);
    c.fill();
  }
  c.restore();
  for (let i = 54; i < 102; i += 2) p.line(x(i), 0, x(i), h, "#30484521");
  for (let i = -8; i < 32; i += 2) p.line(0, y(i), w, y(i), "#30484521");
  if (h - bar - top > 245)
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
  if (!short || (!choose && h > 245))
    p.text(
      "Arabian Sea",
      x(71.8),
      y(10),
      Math.min(24, w * 0.042),
      choose ? "#18425b" : "#e2f8ea",
      "center",
      "EB Garamond",
      1,
    );
  if (!choose)
    p.icon("compass", w * 0.14, h * 0.78, Math.min(74, w * 0.17), "#d5f2db");
  else if (w > 640)
    p.icon("compass", w * 0.12, h * 0.47, Math.min(118, h * 0.21), "#22445acc");
  if (selected) {
    const [a, b] = pos(from),
      [d, e] = pos(selected);
    c.beginPath();
    c.moveTo(a, b);
    const bend = s * (choose ? 1.6 : Math.abs(b - e) > s * 6 ? 6 : 2.7);
    c.quadraticCurveTo((a + d) / 2 - bend, (b + e) / 2, d, e);
    // Reserve a pale strip under the ink where the route crosses the hills.
    c.strokeStyle = choose ? "#fff9e2bb" : "#05242c88";
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = choose ? "#952e29" : "#ffe088";
    c.lineWidth = 2.5;
    c.setLineDash([6, 6]);
    c.stroke();
    c.setLineDash([]);
    if (!choose) {
      c.save();
      c.translate((a + d - bend) / 2, (b + e) / 2);
      c.rotate(Math.atan2(e - b, d - a));
      const marker = new Path2D("M10 0L-8 7L-4 0L-8 -7Z");
      c.fillStyle = cream;
      c.strokeStyle = ink;
      c.lineWidth = 1;
      c.fill(marker);
      c.stroke(marker);
      c.restore();
    }
  }
  for (const port of ports) {
    const [px, py] = pos(port);
    const current = port === from,
      on = port === selected;
    const quests = picker && questMarkers(picker.game, port);
    const badges = markers.filter(({ kind }) => quests?.[kind]);
    const width = 98 + badges.length * 25;
    const left = px > w * 0.58 || px + 17 + width > w;
    const xx = left ? px - 17 - width : px + 17;
    if (!choose && !current && !on) {
      p.ring(px, py, 4, "#664527", cream);
      if (h > 270)
        p.text(
          port,
          xx + 49,
          py + 1,
          17,
          port === "Colombo" ? cream : "#533921",
        );
      continue;
    }
    const hot =
      choose &&
      p.hit(port, Math.min(xx, px - 20), py - 21, width + 37, 42, () => {
        if (!current) choose(port);
      });
    if (on || current) p.ring(px, py, 15, cream, "#18223280");
    p.ring(px, py, 10, cream, current ? "#832d26" : on ? gold : ink);
    p.diamond(px, py, 7, on ? ink : cream);
    p.frame(
      xx,
      py - 15,
      width,
      30,
      !choose ? (on ? "#872f1e" : "#083439") : hot || on ? "#65412a" : ink,
      gold,
      4,
    );
    p.text(port, xx + 49, py + 1, 18);
    badges.forEach(({ icon, color }, i) => {
      p.icon(icon, xx + 107 + i * 25, py, 20, color);
    });
  }
  c.restore();
}
