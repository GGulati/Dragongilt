import { date, flightPlan, goats, load, grain, type Game } from "./game";
import { cream, gold, ink, Paint } from "./paint";
import { shortage } from "./crew";
import { delayed } from "./weather";

const speeds = [1, 2, 4] as const;
export type FlightSpeed = (typeof speeds)[number];
const warning = "#ffbd91";

function controls(
  p: Paint,
  y: number,
  paused: boolean,
  speed: FlightSpeed,
  change: (speed: FlightSpeed | null) => void,
) {
  const x = p.w / 2 - 114;
  const action = paused ? "Resume" : "Pause";
  const hot = p.hit(action, x - 24, y - 24, 48, 48, () =>
    change(paused ? speed : null),
  );
  p.ring(x, y, 23, gold, paused ? gold : hot ? "#39404b" : ink);
  const c = p.c;
  c.fillStyle = paused ? ink : gold;
  if (paused) {
    c.beginPath();
    c.moveTo(x - 5, y - 9);
    c.lineTo(x + 9, y);
    c.lineTo(x - 5, y + 9);
    c.closePath();
    c.fill();
  } else {
    c.fillRect(x - 6, y - 8, 4, 16);
    c.fillRect(x + 2, y - 8, 4, 16);
  }

  const left = x + 36;
  p.frame(left, y - 22, 216, 44, ink, gold);
  for (const [i, rate] of speeds.entries()) {
    const bx = left + i * 72;
    const selected = speed === rate;
    const label = rate + "×";
    const over = p.hit(label, bx, y - 24, 72, 48, () => change(rate));
    if (selected || over)
      p.frame(
        bx + 3,
        y - 19,
        66,
        38,
        selected ? gold : "#39404b",
        selected ? gold : "#39404b",
        5,
      );
    p.text(
      label,
      bx + 36,
      y,
      20,
      selected ? ink : cream,
      "center",
      "Assistant",
      0,
      600,
    );
  }
}

export function flightView(
  p: Paint,
  g: Game,
  progress: number,
  paused: boolean,
  speed: FlightSpeed,
  change: (speed: FlightSpeed | null) => void,
) {
  const f = g.flight!;
  const { c, w, h } = p,
    mid = w / 2,
    short = h < 530;

  const { days, remaining, ashore, arrival } = flightPlan(g);
  const shade = c.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, "#071020fa");
  shade.addColorStop(0.34, "#07102000");
  shade.addColorStop(short ? 0.55 : 0.53, "#07102000");
  shade.addColorStop(short ? 0.82 : 0.83, "#071020eb");
  shade.addColorStop(1, "#060c18");
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  c.shadowColor = "#0b0c13";
  c.shadowBlur = 6;
  const routeSpan = Math.min(330, mid - 14);
  const ry = short ? 26 : 49;
  const titleSize = Math.min(short ? 22 : 30, routeSpan * 0.12);
  const rail = routeSpan - titleSize * 5.12 - 15;
  const marker = mid + (2 * progress - 1) * rail;
  for (const dir of [-1, 1]) {
    const edge = mid + dir * routeSpan;
    p.text(
      dir < 0 ? f.from : f.to,
      edge,
      ry + 1,
      titleSize,
      cream,
      dir < 0 ? "left" : "right",
      "Cinzel",
      0.45,
      600,
      routeSpan - rail - 22,
    );
    p.diamond(mid + dir * rail, ry, 6, gold);
  }
  p.line(mid - rail, ry, mid + rail, ry, "#ffdfa483", 2);
  p.line(mid - rail, ry, marker, ry, gold, 2);
  const radius = short ? 12 : 15;
  p.ring(marker, ry, radius, gold, "#102231");
  p.icon("dragon", marker, ry, radius * 1.42, cream);
  const storm = f.flown === f.stormAt;
  const weather = storm ? "Storm" : f.wind;
  const info =
    date(g, false) + "   ·   " + weather + (paused ? "   ·   Paused" : "");
  p.text(
    info,
    mid,
    ry + (short ? 27 : 36),
    short ? 15 : 18,
    storm ? warning : gold,
    "center",
    "Assistant",
    0,
    600,
  );
  const span = Math.min(156, mid - 22);
  const cy = h - (short ? 33 : 54);
  const sy = cy - (short ? 40 : 53);
  const statusY = sy - (short ? 25 : 37);
  const eta = date({ day: arrival - ashore }, false);
  const status = "Day " + (f.flown + 1) + " of " + days;
  const size = short ? 19 : w < 380 ? 22 : 24;
  if (!short) {
    const rule = statusY + 19;
    p.line(mid - span, rule, mid + span, rule, "#efc87988");
    p.diamond(mid, rule, 5, gold);
  }
  p.text(status, mid - span, statusY, size, cream, "left");
  p.text(
    "Arrive " + eta,
    mid + span,
    statusY,
    size,
    gold,
    "right",
    "EB Garamond",
    0,
    400,
    span + 10,
  );
  if (delayed(f)) {
    const { tired, limit } = shortage(g);
    const [cause, effect] = f.pressed
      ? tired
        ? ["Asha is tired", load(g) + " / " + limit + " kg"]
        : ["Crew unfed", "Morale " + g.morale + "%"]
      : ["Storm delay", "1 extra day"];
    const y = short ? 85 : statusY - 42;
    p.frame(mid - span - 10, y - 17, 2 * span + 20, 34, "#101c2def", "#94674d");
    p.pair(cause, effect, mid - span, mid + span, y, 16, warning, warning);
  }
  for (const [j, i] of [grain, goats].entries()) {
    const x = mid + (j ? 26 : -115);
    const color = g.cargo[i] < remaining ? warning : cream;
    p.icon(
      j ? "Goats" : "Grain",
      x,
      sy,
      19,
      color === warning ? warning : gold,
    );
    p.text(
      (j ? "Goats  " : "Grain  ") + g.cargo[i],
      x + 17,
      sy + 1,
      short ? 16 : 19,
      color,
      "left",
    );
  }
  c.shadowBlur = 0;
  controls(p, cy, paused, speed, change);
}
