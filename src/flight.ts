import { date, flightPlan, goats, load, rations, type Game } from "./game";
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
  p.ring(x, y, 23, gold, hot ? "#39404b" : ink);
  const c = p.c;
  c.fillStyle = gold;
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
  p.small(date(g), mid, short ? 18 : 36, 13, gold);
  p.text(
    f.from + "  →  " + f.to,
    mid,
    short ? 45 : 76,
    short ? 24 : w < 450 ? 32 : 40,
  );
  const span = Math.min(156, mid - 22);
  if (!short) p.pair("Weather", f.wind, mid - span, mid + span, 113, 17);
  const cy = h - (short ? 33 : 54);
  const sy = cy - (short ? 40 : 53);
  const statusY = sy - (short ? 25 : 37);
  const eta = date({ day: arrival - ashore }, false);
  const status = "Day " + (f.flown + 1) + " of " + days;
  const size = short ? 19 : w < 380 ? 22 : 24;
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
    const y = short ? 82 : statusY - 42;
    p.frame(mid - span - 10, y - 17, 2 * span + 20, 34, "#101c2def", "#94674d");
    p.pair(cause, effect, mid - span, mid + span, y, 16, warning, warning);
  }
  for (const [j, i] of [rations, goats].entries()) {
    const x = mid + (j ? 26 : -115);
    const color = g.cargo[i] < remaining ? warning : cream;
    p.icon(
      j ? "Goats" : "Rations",
      x,
      sy,
      19,
      color === warning ? warning : gold,
    );
    p.text(
      (j ? "Goats  " : "Rations  ") + g.cargo[i],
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
