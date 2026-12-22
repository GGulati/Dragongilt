import land from "./land.txt?raw";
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
type PortArt = Partial<Record<Port, HTMLImageElement>>;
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
  art: PortArt,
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
    top = short ? 46 : 82;
  drawMap(p, wash, g.port, selected, top, bar, { game: g, choose, art });
  const mid = w / 2,
    ty = short ? 25 : 35;
  const titleSize = short ? 23 : Math.min(34, w / 12);
  p.text("Trade Atlas", mid, ty, titleSize, cream, "center", "Cinzel", 1);
  for (const dir of [-1, 1]) {
    const x = mid + dir * (titleSize * 3.8 + 7);
    const length = Math.min(82, mid - Math.abs(x - mid) - 62);
    if (length > 0) {
      p.line(x, ty, x + dir * length, ty, gold);
      p.diamond(x, ty, 5, gold);
    }
  }
  if (!short)
    p.text(
      g.port + "   ·   " + date(g),
      mid,
      65,
      17,
      gold,
      "center",
      "Assistant",
      0,
      600,
    );
  const closeY = short ? 23 : 33;
  const hot = p.hit("Back", w - 59, 0, 59, top, close);
  p.ring(w - 31, closeY, 17, gold, hot ? "#653e29" : ink);
  p.icon("close", w - 31, closeY, 20, cream);
  if (!selected) {
    const prompt = h - bar / 2 - 10;
    p.text("Choose a destination", mid, prompt, narrow ? 25 : 29);
    markers.forEach(({ icon, color, label }, i) => {
      const x = mid - 103 + i * 119;
      const y = prompt + 31;
      p.icon(icon, x, y, 19, color);
      p.text(label, x + 15, y, 15, color, "left", "Assistant", 0, 600);
    });
    return;
  }
  const panel = Math.min(790, w - 8);
  p.frame(
    mid - panel / 2,
    h - bar,
    panel,
    bar + 12,
    "#101d29ed",
    "#ccaa6e",
    10,
  );
  p.diamond(mid, h - bar, 7, gold);
  const trip = route(g, selected);
  const { days, cost, space, crew, dragon, kg, wind } = trip;
  const left = narrow ? 16 : Math.max(18, w / 2 - 365);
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
  p.pair(
    trip.season + " · " + wind,
    trip.risk ? trip.risk + "% storm risk" : "Clear skies",
    left,
    end,
    y0 + (tight ? 21 : 27),
    15,
    cream,
    gold,
    0.62,
  );
  const sy = y0 + (tight ? 44 : 59);
  for (const [j, i] of [grain, goats].entries()) {
    const px = left + j * col + j * 10,
      ok = g.cargo[i] >= days;
    p.icon(i === grain ? "Grain" : "Goats", px + 9, sy, 18);
    p.text(
      i === grain ? "Grain" : "Goats",
      px + 22,
      sy,
      w < 360 ? 15 : 17,
      cream,
      "left",
    );
    p.text(
      g.cargo[i] + " / " + days + (days === 1 ? " day" : " days"),
      left + (j + 1) * col - (j ? 6 : 14),
      sy,
      col < 165 ? 13 : 15,
      ok ? "#abe0bf" : "#ffb48f",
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
  picker?: { game: Game; choose: (port: Port) => void; art: PortArt },
) {
  const choose = picker?.choose;
  const { c, w, h } = p;
  const s = Math.min((h - bar - top) / 16.5, w / 15);
  const x = (lng: number) => w * 0.49 + (lng - 76) * s,
    y = (lat: number) => top + (h - bar - top) * 0.5 + (13 - lat) * s;
  const pos = (port: Port) => [x(coords[port][0]), y(coords[port][1])] as const;
  c.save();
  // Two washes share one sheet. Clip the landscape to the projected land
  // so the ink coastline always tracks the ports as the chart resizes.
  function paper(land: boolean) {
    const half = wash.naturalHeight / 2;
    if (half) {
      const scale = Math.max(w / wash.naturalWidth, h / (half * 0.92));
      const sw = w / scale,
        sh = h / scale;
      c.drawImage(
        wash,
        (wash.naturalWidth - sw) / 2,
        (land ? half : 0) + (half - sh) / 2,
        sw,
        sh,
        0,
        0,
        w,
        h,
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
  c.restore();
  for (let i = 54; i < 102; i += 2) p.line(x(i), 0, x(i), h, "#ffe6ae38");
  for (let i = -8; i < 32; i += 2) p.line(0, y(i), w, y(i), "#ffe6ae38");
  if (picker) {
    // The coastline data ends at 52° E and 103° E. Fade out before
    // those cut edges become visible on wide, shallow screens.
    if (x(52) > -12 || x(103) < w + 12) {
      const edges = c.createLinearGradient(x(53), 0, x(102), 0);
      edges.addColorStop(0, ink);
      edges.addColorStop(0.22, "#11192500");
      edges.addColorStop(0.78, "#11192500");
      edges.addColorStop(1, ink);
      c.fillStyle = edges;
      c.fillRect(0, 0, w, h);
    }
    // Keep the chart visible behind the gilded heading and route details.
    const shade = c.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, "#080e19");
    shade.addColorStop(top / h, "#0c1929ca");
    shade.addColorStop((top + 36) / h, "#0c192900");
    shade.addColorStop((h - bar - 42) / h, "#0c192900");
    shade.addColorStop((h - bar + 12) / h, "#0c1929e6");
    shade.addColorStop(1, "#080e19");
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
  }
  c.save();
  c.shadowBlur = 5;
  c.shadowColor = "#13262f";
  if (s > 18 && w > 495)
    p.text(
      "India",
      x(80.4),
      y(17.4),
      Math.min(27, s * 0.85),
      cream,
      "center",
      "Cinzel",
      4,
    );
  if (s > 18)
    p.text(
      "Arabian Sea",
      x(71.5),
      y(10.5),
      Math.min(24, w * 0.042),
      cream,
      "center",
      "EB Garamond",
      1,
      "italic",
    );
  if (w > 640 || !choose)
    p.icon(
      "compass",
      w * 0.13,
      h * 0.47,
      Math.min(124, h * 0.2, w * 0.16),
      gold,
    );
  c.restore();
  if (selected) {
    const [a, b] = pos(from),
      [d, e] = pos(selected);
    c.beginPath();
    c.moveTo(a, b);
    const bend = s * (choose ? 1.6 : Math.abs(b - e) > s * 6 ? 6 : 2.7);
    c.quadraticCurveTo((a + d) / 2 - bend, (b + e) / 2, d, e);
    c.strokeStyle = "#05242ca8";
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = "#ffe088";
    c.lineWidth = 2.5;
    c.setLineDash([6, 6]);
    c.stroke();
    c.setLineDash([]);
    if (!choose || s > 18) {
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
    const left = port === "Colombo";
    if (!picker) {
      const xx = left ? px - 66 : px + 66;
      if (!current && !on) {
        p.ring(px, py, 4, "#664527", cream);
        if (h > 270) p.text(port, xx, py + 1, 17, left ? cream : "#533921");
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
    const compact = s < 17;
    const r = compact ? 15 : Math.min(33, s * 1.03);
    const height = compact ? 32 : 50;
    const width = (compact ? 96 : 118) + badges.length * 24;
    // Stagger the two northern ports on very shallow charts.
    const west = left || (compact && port === "Bombay" && px > width + r - 6);
    const start = west ? px - r - width + 10 : px + r - 10;
    const hot = p.hit(
      port,
      Math.min(start, px - r) - 3,
      py - Math.max(21, height / 2),
      width + 2 * r,
      Math.max(42, height),
      () => {
        if (!current) picker.choose(port);
      },
    );
    c.save();
    c.shadowColor = "#061625bb";
    c.shadowBlur = 8;
    c.shadowOffsetY = 3;
    const edge = on || hot ? cream : gold;
    p.frame(
      start,
      py - height / 2,
      width,
      height,
      current ? "#602823" : on || hot ? "#134847" : "#102036",
      edge,
      8,
    );
    p.ring(px, py, r + 2, edge, ink);
    c.restore();
    const img = picker.art[port];
    if (img?.naturalWidth) {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      c.save();
      c.beginPath();
      c.arc(px, py, r, 0, 2 * Math.PI);
      c.clip();
      c.drawImage(
        img,
        (img.naturalWidth - side) / 2,
        (img.naturalHeight - side) / 2,
        side,
        side,
        px - r,
        py - r,
        2 * r,
        2 * r,
      );
      c.restore();
    } else p.icon("court", px, py, r);
    p.ring(px, py, r, edge);
    const label = start + (width - badges.length * 24) / 2 + (west ? -5 : 5);
    p.text(port, label, py - (compact ? 0 : 8), compact ? 17 : 22);
    if (!compact) {
      const days = route(picker.game, port).days;
      p.text(
        current ? "You are here" : days + (days === 1 ? " day" : " days"),
        label,
        py + 12,
        14,
        edge,
        "center",
        "Assistant",
        0,
        600,
      );
    }
    badges.forEach(({ icon, color }, i) => {
      p.icon(
        icon,
        start + width - (west ? 25 : 15) - (badges.length - i - 1) * 24,
        py,
        20,
        color,
      );
    });
  }
  c.restore();
}
