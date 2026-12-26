import { openChart, type AtlasArt } from "./chart";
import { questMarkers } from "./quests";
import { Paint, cream, gold } from "./paint";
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
export function atlas(
  p: Paint,
  art: AtlasArt,
  g: Game,
  selected: Port | null,
  choose: (port: Port) => void,
  depart: (port: Port) => void,
  close: () => void,
  buy: (port: Port) => void,
  work: (port: Port) => void,
  market: () => void,
) {
  const { w, h, c } = p;
  const short = h < 510,
    narrow = w < 580;
  const plan = narrow ? (short ? 166 : 188) : 132;
  const legend = short
    ? w < 550
      ? 82
      : 62
    : narrow
      ? Math.min(133, h * 0.16)
      : 84;
  const bar = selected ? plan : legend;
  const mid = w / 2;
  c.fillStyle = "#130b0870";
  c.fillRect(0, 0, w, h);
  drawMap(p, art, g.port, selected, {
    game: g,
    choose,
    height: h - bar,
    pageHeight: h - (plan + legend) / 2,
  });
  const closeX = w - 28,
    closeY = 30;
  const hot = p.hit("Back", w - 56, 0, 56, 58, close);
  p.ring(closeX, closeY, 17, gold, hot ? claret : navy);
  p.icon("close", closeX, closeY, 20, cream);
  const panelTop = h - bar;
  const shade = c.createLinearGradient(0, panelTop, 0, h);
  shade.addColorStop(0, "#150d0bb0");
  shade.addColorStop(1, "#140906ec");
  c.fillStyle = shade;
  c.fillRect(0, panelTop, w, bar);
  if (!selected) {
    const prompt = panelTop + (short ? 16 : bar * 0.29);
    p.text(
      "Choose a destination",
      mid,
      prompt,
      short ? 21 : narrow ? 25 : 28,
      cream,
      "center",
      "EB Garamond",
      0,
      "italic",
    );
    const when = g.port + "   ·   " + date(g);
    const oneLine = w >= 550;
    const base = panelTop + (short ? 43 : bar * 0.74);
    if (oneLine) p.text(when, mid - 37, base, 16, gold, "right");
    else p.text(when, mid, panelTop + bar * 0.54, 15, gold);
    markers.forEach(({ icon, color, label }, i) => {
      const x = mid + (oneLine ? 0 : -106) + i * 120,
        y = oneLine ? base : panelTop + bar * 0.8;
      badge(p, x, y, icon, color);
      p.text(label, x + 17, y, 16, cream, "left");
    });
    return;
  }
  const panel = Math.min(792, w - 24);
  const edge = mid - panel / 2;
  p.frame(edge, panelTop + 3, panel, bar - 8, parchment, brass, 7);
  p.frame(
    edge + 4,
    panelTop + 7,
    panel - 8,
    bar - 16,
    "transparent",
    "#ad77408c",
    4,
  );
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

// Both views use the port locations printed on the selected plate.
// The contract preview is read-only and has no destination hit targets.
export function drawMap(
  p: Paint,
  art: AtlasArt,
  from: Port,
  selected: Port | null,
  picker?: {
    game: Game;
    choose: (port: Port) => void;
    height: number;
    pageHeight: number;
  },
) {
  const chart = openChart(p, art, picker?.height ?? p.h, picker?.pageHeight);
  const { c } = p;
  if (selected) {
    const a = chart.port(from),
      b = chart.port(selected);
    const bend = Math.min(Math.abs(b.y - a.y) * 0.35, chart.scale * 91);
    const mx = (a.x + b.x) / 2,
      my = (a.y + b.y) / 2;
    c.save();
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.quadraticCurveTo(mx - bend, my, b.x, b.y);
    c.lineCap = "round";
    c.strokeStyle = "#fff1cbcf";
    c.lineWidth = 4.5;
    c.stroke();
    c.strokeStyle = claret;
    c.lineWidth = 2.8;
    c.setLineDash([3, 6]);
    c.stroke();
    c.setLineDash([]);
    if (Math.abs(a.y - b.y) > 54) {
      c.translate(mx - bend / 2, my);
      c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
      const arrow = new Path2D("M9 0L-7 6L-4 0L-7 -6Z");
      c.fillStyle = claret;
      c.strokeStyle = cream;
      c.lineWidth = 1.4;
      c.fill(arrow);
      c.stroke(arrow);
    }
    c.restore();
  }
  // Divide the space between the northern harbours on short landscape pages.
  const split = (chart.port("Bombay").nameY + chart.port("Goa").nameY) / 2;
  for (const port of ports) {
    const { x, y, nameX, nameY } = chart.port(port);
    const current = port === from,
      on = port === selected;
    if (!picker && !on && !current) continue;
    const compact = chart.scale < 0.52;
    const size = Math.max(13, Math.min(18, chart.scale * 18));
    const below = nameY + Math.max(16, chart.scale * 20);
    const half = Math.max(40, chart.scale * 54);
    const left = Math.min(x - 19, nameX - half);
    const quests = picker && questMarkers(picker.game, port);
    const seals = markers.filter((m) => quests?.[m.kind]);
    const sealX =
      nameX +
      (compact
        ? -11.5 * (seals.length - 1)
        : (current ? size * 2.65 : size * 1.55) + 13);
    const right = Math.max(
      x + 38,
      nameX + half,
      seals.length ? sealX + (seals.length - 1) * 23 + 12 : 0,
    );
    const top = Math.max(
      port === "Goa" ? split : 0,
      Math.min(
        y - Math.max(20, chart.scale * 46),
        nameY - Math.max(20, chart.scale * 29),
      ),
    );
    const bottom = Math.min(
      port === "Bombay" ? split : p.h,
      Math.max(y + 27, below + Math.max(22, chart.scale * 30)),
    );
    const hot =
      picker &&
      p.hit(port, left, top, right - left, bottom - top, () => {
        if (!current) picker.choose(port);
      });
    const r = picker ? (compact ? 5 : 7) : 4;
    c.save();
    c.shadowColor = "#47240b99";
    c.shadowBlur = 4;
    c.shadowOffsetY = 2;
    if (on || hot) p.ring(x, y, r + 4, claret, "#ffeec0a8");
    p.ring(x, y, r + 1, "#512f12", gold);
    c.restore();
    p.ring(x, y, r - 1, "#ae772e", current ? claret : on || hot ? navy : cream);
    p.diamond(x, y, r * 0.75, current || on || hot ? gold : claret);
    if (!picker) continue;
    const days = route(picker.game, port).days;
    const text = current
      ? "You are here"
      : days + (days === 1 ? " day" : " days");
    if (!compact) {
      c.save();
      c.translate(nameX, below);
      c.scale(current ? size * 3.6 : size * 2.4, size * 0.94);
      const wash = c.createRadialGradient(0, 0, 0.5, 0, 0, 1);
      wash.addColorStop(0, "#ffefcffa");
      wash.addColorStop(1, "#ffe9af00");
      c.fillStyle = wash;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
      c.save();
      c.shadowColor = "#fff1ca";
      c.shadowBlur = 3;
      p.text(
        text,
        nameX,
        below,
        size,
        hot || on ? navy : claret,
        "center",
        "EB Garamond",
        0,
        "italic",
      );
      c.restore();
    }
    seals.forEach(({ icon, color }, i) => {
      badge(p, sealX + i * 23, below, icon, color);
    });
  }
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
