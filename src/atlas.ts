import { geography, ornament, type Engravings } from "./chart";
import { questMarkers } from "./quests";
import { Paint, cream, gold, ink } from "./paint";
import {
  ports,
  date,
  route,
  grain,
  goats,
  money,
  roostWage,
  type Game,
  type Port,
} from "./game";
const navy = "#142e45",
  claret = "#85291e",
  brass = "#996128",
  parchment = "#fff1cc",
  pine = "#185340";
const markers = [
  { kind: "story", icon: "dragon", color: "#822740", label: "Story quest" },
  { kind: "job", icon: "journal", color: "#105553", label: "Active job" },
] as const;
const coords = {
  Bombay: [72.88, 19.08],
  Goa: [73.82, 15.49],
  Colombo: [79.86, 6.93],
};
export function atlas(
  p: Paint,
  wash: HTMLImageElement,
  art: Engravings,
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
          : 188
        : 132
      : narrow
        ? 148
        : short
          ? 89
          : 120,
    top = short ? 56 : 82;
  drawMap(p, wash, g.port, selected, top, bar, { game: g, choose, art });
  const mid = w / 2;
  const closeX = w - 36,
    closeY = short ? 34 : 38;
  const hot = p.hit("Back", w - 62, 6, 58, Math.max(56, top - 6), close);
  p.ring(closeX, closeY, 18, navy, gold);
  p.ring(closeX, closeY, 15, gold, hot ? claret : navy);
  p.icon("close", closeX, closeY, 20, cream);
  if (!selected) {
    const prompt = h - bar / 2 - (short ? 9 : 4);
    const width = Math.min(w - 52, 382);
    const c = p.c;
    c.save();
    c.translate(mid, prompt + 7);
    c.scale(width * 0.65, short ? 46 : 76);
    const glow = c.createRadialGradient(0, 0, 0.22, 0, 0, 1);
    glow.addColorStop(0, "#fff1cfe6");
    glow.addColorStop(1, "#fff1cf00");
    c.fillStyle = glow;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
    p.text(
      "Choose a destination",
      mid,
      prompt,
      short ? 22 : narrow ? 26 : 30,
      navy,
      "center",
      "EB Garamond",
      0,
      "italic",
      width - 4,
    );
    const span = Math.min(width / 2 - 9, 148);
    if (!short)
      for (const dir of [-1, 1]) {
        p.line(
          mid + dir * 6,
          prompt - 25,
          mid + dir * span,
          prompt - 25,
          brass,
        );
        p.diamond(mid + dir * span, prompt - 25, 4, brass);
      }
    if (!short) p.diamond(mid, prompt - 25, 7, brass);
    markers.forEach(({ icon, color, label }, i) => {
      const x = mid - 106 + i * 124,
        y = prompt + (short ? 23 : 31);
      badge(p, x, y, icon, color);
      p.text(label, x + 16, y, 16, navy, "left", "EB Garamond", 0, 500);
    });
    return;
  }
  const panel = Math.min(792, w - 24);
  const edge = mid - panel / 2;
  p.frame(edge, h - bar, panel, bar - 5, navy, brass, 9);
  p.frame(edge + 3, h - bar + 3, panel - 6, bar - 11, parchment, gold, 7);
  p.diamond(mid, h - bar + 2, 8, brass);
  const trip = route(g, selected);
  const { days, cost, space, crew, dragon, kg, wind } = trip;
  const left = narrow ? 25 : Math.max(26, w / 2 - 365);
  const bw = narrow ? w - 2 * left : Math.min(224, w * 0.33);
  const by = h - (narrow ? 59 : bar / 2 + 1);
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
    navy,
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
    claret,
    "right",
    "Assistant",
  );
  p.pair(
    trip.season + " · " + wind,
    trip.risk ? trip.risk + "% storm risk" : "Clear skies",
    left,
    end,
    y0 + (tight ? 21 : 27),
    15,
    navy,
    claret,
    0.62,
  );
  const sy = y0 + (tight ? 44 : 59);
  for (const [j, i] of [grain, goats].entries()) {
    const px = left + j * col + j * 10,
      ok = g.cargo[i] >= days;
    p.icon(i === grain ? "Grain" : "Goats", px + 9, sy, 18, brass);
    p.text(
      i === grain ? "Grain" : "Goats",
      px + 22,
      sy,
      w < 360 ? 15 : 17,
      navy,
      "left",
    );
    p.text(
      g.cargo[i] + " / " + days + (days === 1 ? " day" : " days"),
      left + (j + 1) * col - (j ? 6 : 14),
      sy,
      col < 165 ? 13 : 15,
      ok ? pine : claret,
      "right",
      "Assistant",
    );
  }
  const needs = [];
  if (crew) needs.push(crew + " grain");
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
  const ny = sy + (tight ? 22 : short ? 25 : 27);
  if (cost && !space && !trip.unavailable && cost <= g.cash)
    p.pair(note, kg + " kg", left, end, ny, 15, navy, claret, 0.74);
  else p.text(note, left, ny, 16, cost ? claret : pine, "left", "Assistant");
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
  const hotAction = p.hit(label, bx, by, bw, 44, act);
  p.frame(bx, by, bw, 44, hotAction ? claret : navy, brass, 7);
  p.frame(bx + 4, by + 4, bw - 8, 36, "transparent", gold, 4);
  if (!price) p.small(label, bx + bw / 2, by + 22, 15, cream);
  if (price)
    p.pair(label, price, bx + 14, bx + bw - 14, by + 22, 16, cream, gold, 0.65);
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
  picker?: { game: Game; choose: (port: Port) => void; art: Engravings },
) {
  const choose = picker?.choose;
  const { c, w, h } = p;
  const s = Math.min((h - bar - top) / 16.5, w / 15);
  const x = (lng: number) => w * 0.49 + (lng - 76) * s,
    y = (lat: number) => top + (h - bar - top) * 0.5 + (13 - lat) * s;
  const pos = (port: Port) => [x(coords[port][0]), y(coords[port][1])] as const;
  c.save();
  geography(p, wash, { x, y, s });
  if (picker)
    ornament(
      p,
      { x, y, s },
      picker.art,
      from + "   ·   " + date(picker.game),
      bar,
    );
  if (selected) {
    const [a, b] = pos(from),
      [d, e] = pos(selected);
    c.beginPath();
    c.moveTo(a, b);
    const bend = s * (choose ? 1.6 : Math.abs(b - e) > s * 6 ? 6 : 2.7);
    c.quadraticCurveTo((a + d) / 2 - bend, (b + e) / 2, d, e);
    c.strokeStyle = "#fff5c9df";
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = claret;
    c.lineWidth = 3;
    c.setLineDash([6, 6]);
    c.stroke();
    c.setLineDash([]);
    if (!choose || s > 18) {
      c.save();
      c.translate((a + d - bend) / 2, (b + e) / 2);
      c.rotate(Math.atan2(e - b, d - a));
      const marker = new Path2D("M10 0L-8 7L-4 0L-8 -7Z");
      c.fillStyle = claret;
      c.strokeStyle = cream;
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
    const left = port === "Colombo";
    if (!picker) {
      const xx = left ? px - 66 : px + 66;
      if (!current && !on) {
        p.ring(px, py, 4, "#664527", cream);
        if (h > 270) p.text(port, xx, py + 1, 17, navy);
        continue;
      }
      p.ring(px, py, 10, cream, current ? "#832d26" : gold);
      p.diamond(px, py, 7, on ? ink : cream);
      p.frame(xx - 49, py - 15, 98, 30, on ? "#872f1e" : "#083439", gold, 4);
      p.text(port, xx, py + 1, 18);
      continue;
    }
    const quests = questMarkers(picker.game, port);
    const badges = markers.filter(({ kind }) => quests[kind]);
    // A gilded stud sits on the true bearing of each port. Put its silk
    // ribbon on the side with room, away from the neighbouring harbour.
    const compact = s < 17;
    const r = compact ? 10 : Math.min(15, s * 0.53);
    const height = compact ? 31 : 47;
    const width = (compact ? 91 : 113) + badges.length * 25;
    // Separate the northern labels on shallow screens without moving
    // the studs or routes away from the actual port positions.
    const gap = (coords.Bombay[1] - coords.Goa[1]) * s;
    const shift = Math.max(0, (44 - gap) / 2);
    const ribbonY = py + (left ? 0 : port === "Bombay" ? -shift : shift);
    const start = left ? px - width : px;
    const hot = p.hit(
      port,
      Math.min(start, px - r) - 5,
      ribbonY - Math.max(22, height / 2),
      width + r + 10,
      Math.max(44, height),
      () => {
        if (!current) picker.choose(port);
      },
    );
    const dark = current || on || hot;
    const fill = current ? claret : dark ? navy : parchment;
    const border = dark ? gold : brass;
    c.save();
    c.shadowColor = "#47210674";
    c.shadowBlur = 5;
    c.shadowOffsetY = 3;
    p.frame(start, ribbonY - height / 2, width, height, fill, "#51341f", 6);
    c.restore();
    p.frame(
      start + 3,
      ribbonY - height / 2 + 3,
      width - 6,
      height - 6,
      "transparent",
      border,
      4,
    );
    const label = start + (width - badges.length * 25) / 2 + (left ? -7 : 7);
    p.text(
      port,
      label,
      ribbonY - (compact ? -1 : 7),
      compact ? 17 : 22,
      dark ? cream : navy,
      "center",
      "EB Garamond",
      0,
      500,
    );
    if (!compact) {
      const days = route(picker.game, port).days;
      p.text(
        current ? "You are here" : days + (days === 1 ? " day" : " days"),
        label,
        ribbonY + 11,
        13,
        dark ? gold : claret,
        "center",
        "Assistant",
        0,
        600,
      );
    }
    badges.forEach(({ icon, color }, i) =>
      badge(
        p,
        start + width - (left ? r + 14 : 18) - (badges.length - i - 1) * 25,
        ribbonY,
        icon,
        color,
      ),
    );
    const metal = c.createLinearGradient(px - r, py - r, px + r, py + r);
    ["#5d351b", "#ffe19a", "#a96328", "#fff2ae", "#713c17"].forEach((v, i) =>
      metal.addColorStop(i / 4, v),
    );
    if (on || hot) p.ring(px, py, r + 4, claret);
    p.ring(px, py, r + 1, "#453021", brass);
    c.fillStyle = metal;
    c.fill();
    p.ring(
      px,
      py,
      r * 0.71,
      "#60391a",
      current ? claret : on ? navy : "#fff4c9",
    );
    p.diamond(px, py, r * 0.62, current || on ? gold : claret);
  }
  c.restore();
}
function badge(
  p: Paint,
  x: number,
  y: number,
  icon: (typeof markers)[number]["icon"],
  color: string,
) {
  p.ring(x, y, 11, gold, color);
  p.icon(icon, x, y, 16, icon === "dragon" ? gold : "#bdf1e1");
}
