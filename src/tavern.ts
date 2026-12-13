import { type Game, date, goods, weight, money } from "./game";
import {
  accept,
  buyRound,
  deliver,
  offers,
  roundCost,
  moraleStep,
  taverns,
  type Contract,
} from "./crew";
import { Paint, cream, gold, ink } from "./paint";
import type { Cue } from "./audio";

const mint = "#a8e0c6",
  coral = "#ffb88c";
export function jobLabel(job: Contract) {
  return job.good === null
    ? "Sealed letter"
    : job.quantity + " × " + goods[job.good];
}
export function tavern(
  p: Paint,
  g: Game,
  art: HTMLImageElement,
  commit: (cue: Cue) => void,
  close: () => void,
) {
  const { c, w, h } = p;
  const split = w >= 580 && w > h * 1.15;
  const width = split
    ? Math.max(330, Math.min(500, w * 0.52))
    : Math.min(540, w);
  const side = split ? w - width : 0;
  const x = split ? side : (w - width) / 2;
  const compact = h < 490;
  const panel = compact ? Math.min(321, h - 12) : Math.min(430, h * 0.75);
  const y = split ? (h - panel) / 2 : h - panel;
  const left = x + 16,
    right = x + width - 16,
    mid = x + width / 2;
  const picW = split ? side : w,
    picH = split ? h : Math.max(y + 55, 165);
  c.fillStyle = "#100f17";
  c.fillRect(0, 0, w, h);
  if (art.naturalWidth) {
    const scale = Math.max(picW / art.naturalWidth, picH / art.naturalHeight);
    const pw = art.naturalWidth * scale,
      ph = art.naturalHeight * scale;
    c.drawImage(art, (picW - pw) / 2, Math.min(0, (picH - ph) * 0.13), pw, ph);
  }
  const fade = c.createLinearGradient(0, 0, 0, picH);
  fade.addColorStop(0, "#070d17aa");
  fade.addColorStop(0.27, "#090e1800");
  fade.addColorStop(0.65, "#100b1900");
  fade.addColorStop(1, "#100f17");
  c.fillStyle = fade;
  c.fillRect(0, 0, picW, picH);
  if (split) {
    c.fillStyle = ink;
    c.fillRect(x, 0, width, h);
    p.line(x, 0, x, h, gold);
  } else p.frame(x, y, width, panel + 8, ink, gold, 9);
  const info = (
    s: string,
    px: number,
    py: number,
    color = cream,
    size = 15,
    max = width - 32,
    align: CanvasTextAlign = "left",
  ) => p.text(s, px, py, size, color, align, "Assistant", 0, 600, max);
  const text = (
    s: string,
    px: number,
    py: number,
    size: number,
    max: number,
    color = cream,
  ) => p.text(s, px, py, size, color, "left", "EB Garamond", 0, 400, max);
  const head = y + (compact ? 25 : 37);
  if (!compact)
    p.small(g.port + "  ·  " + date(g, false), left, y + 19, 12, gold, "left");
  text(
    taverns[g.port],
    left,
    head + (compact ? 0 : 10),
    compact ? 24 : 29,
    width - 95,
  );
  const hot = p.hit("Close", right - 38, head - 23, 48, 46, close);
  p.ring(right - 14, head, 17, gold, hot ? "#514134" : ink);
  p.icon("close", right - 14, head, 21);
  const ry = y + (compact ? 76 : 105);
  p.line(left, ry - 30, right, ry - 30, "#bc965b77");
  const buttonW = Math.min(185, width * 0.46);
  info(
    "Crew morale  " + g.morale + "%",
    left,
    ry - 10,
    g.morale < 100 ? coral : mint,
    16,
    width - buttonW - 40,
  );
  info(money(g.cash), left, ry + 11, cream, 16, width - buttonW - 40);
  const full = g.morale >= 100;
  p.button(
    full ? "Full morale" : "Round · " + money(roundCost),
    right - buttonW,
    ry - 22,
    buttonW,
    44,
    full || g.cash < roundCost
      ? null
      : () => {
          if (buyRound(g)) commit("buy");
        },
    !full,
    "Round",
  );
  const label = ry + (compact ? 36 : 42);
  info(
    full
      ? g.job
        ? "The crew are in high spirits."
        : "Supply goods from your hold at delivery."
      : "Buy a round  ·  +" +
          Math.min(moraleStep, 100 - g.morale) +
          " morale" +
          (g.cash < roundCost ? "  ·  Short " + money(roundCost - g.cash) : ""),
    mid,
    label,
    gold,
    14,
    width - 32,
    "center",
  );
  const top = label + (compact ? 15 : 22);
  const cardH = (y + panel - top - 20) / 2;
  const job = g.job;
  const list = job ? [job] : offers(g);
  list.forEach((item, i) => {
    const ty = top + i * (cardH + 7),
      cy = ty + cardH / 2;
    const edge = right - 10;
    const bw = compact ? 83 : 92;
    const base = left + 11;
    const gap = compact ? 20 : Math.min(25, cardH * 0.27);
    p.frame(left, ty, width - 32, cardH, "#f5deb1", "#ae8146", 6);
    const delivered = item.good === null || g.cargo[item.good] >= item.quantity;
    const active = !!job;
    const here = g.port === item.to;
    text(
      item.title,
      base,
      cy - gap,
      compact ? 18 : 21,
      width - 58 - bw,
      "#35251e",
    );
    info(
      item.to + "  ·  By " + date({ day: item.due }, false),
      base,
      cy,
      "#69412a",
      15,
      width - 58 - bw,
    );
    p.icon(
      item.good === null ? "letter" : goods[item.good],
      base + 8,
      cy + gap,
      17,
      "#543421",
    );
    info(
      jobLabel(item) +
        "  ·  " +
        (item.good === null ? 0 : weight[item.good] * item.quantity) +
        " kg",
      base + 21,
      cy + gap,
      "#42271e",
      14,
      width - 80 - bw,
    );
    p.text(money(item.reward), edge - bw / 2, cy - 23, 19, ink);
    p.button(
      active ? (here ? "Deliver" : "Taken") : "Accept",
      edge - bw,
      cy - 10,
      bw,
      42,
      active
        ? here && delivered
          ? () => {
              if (deliver(g)) commit("sell");
            }
          : null
        : () => {
            if (accept(g, i)) commit("open");
          },
      false,
      "Job " + i,
    );
  });
  if (job) {
    const ready = job.good === null || g.cargo[job.good] >= job.quantity;
    info(
      "Deliver at " + taverns[job.to] + " in " + job.to,
      mid,
      top + cardH * 1.38,
      gold,
      16,
      width - 34,
      "center",
    );
    info(
      job.good === null
        ? "The letter is safe in your Journal."
        : ready
          ? "All required goods are aboard."
          : "Supply " + jobLabel(job) + " from your hold.",
      mid,
      top + cardH * 1.38 + 23,
      ready ? mint : coral,
      15,
      width - 34,
      "center",
    );
  }
}
