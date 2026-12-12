import { date, goats, grounded, rations, type Game } from "./game";
import { cream, gold, Paint } from "./paint";
import { delayed, duration } from "./weather";

export function flightView(
  p: Paint,
  g: Game,
  progress: number,
  paused: boolean,
  toggle: () => void,
  step: () => void,
) {
  const f = g.flight!;
  const { c, w, h } = p,
    mid = w / 2,
    short = h < 675;
  const landed = grounded(g),
    storm = f.flown === f.stormAt,
    days = duration(f);
  const shade = c.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, "#071020fa");
  shade.addColorStop(0.34, "#07102000");
  shade.addColorStop(short ? 0.56 : 0.53, "#07102000");
  shade.addColorStop(short ? 0.86 : 0.83, "#071020eb");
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
  c.shadowBlur = 0;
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
