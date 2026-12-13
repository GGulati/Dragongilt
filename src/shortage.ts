import { abandonCost, disposable, moraleStep, shortage } from "./crew";
import { date, goods, load, money, weight, type Game } from "./game";
import { cream, gold, ink, Paint } from "./paint";

const warning = "#ffb589";
export class CargoChoice {
  // This is a draft. A reload or choosing to forage must never remove cargo.
  private drop = goods.map(() => 0);
  private page = 0;

  draw(
    p: Paint,
    g: Game,
    refresh: () => void,
    resolve: (drop?: number[]) => void,
  ) {
    const { w, h, c } = p,
      mid = w / 2;
    const { hungry, tired, excess, limit } = shortage(g);
    const items = excess
      ? goods.map((_, i) => i).filter((i) => disposable(g, i) > 0)
      : [];
    const shed = load({ cargo: this.drop });
    const width = Math.min(w - 12, 460),
      left = mid - width / 2 + 14,
      right = w - left;
    const spacious = h >= 500;
    const rows = Math.min(
      items.length,
      Math.floor((h - (spacious ? 296 : 236)) / 50),
    );
    const pages = rows ? Math.ceil(items.length / rows) : 1;
    this.page = Math.min(this.page, pages - 1);
    const height = (excess ? 224 + rows * 50 : 184) + (h >= 500 ? 40 : 0);
    const bottom = h - (h >= 500 ? 26 : 6),
      top = bottom - height;
    c.fillStyle = "#060d1c55";
    c.fillRect(0, 0, w, h);
    p.frame(mid - width / 2, top, width, height, ink, gold, 9);
    const info = (
      s: string,
      y: number,
      color = cream,
      size = 16,
      x = mid,
      max = width - 30,
    ) => p.text(s, x, y, size, color, "center", "Assistant", 0, 600, max);
    if (spacious)
      p.small(g.flight!.to + "  ·  One day to go", mid, top + 23, 12);
    const head = top + (spacious ? 55 : 22);
    p.text(
      hungry && tired
        ? "Out of rations and goats"
        : hungry
          ? "Out of rations"
          : "Out of goats",
      mid,
      head,
      spacious ? 28 : 24,
    );
    const consequences = [];
    if (hungry)
      consequences.push(
        "Morale " +
          g.morale +
          "% → " +
          Math.max(0, g.morale - moraleStep) +
          "%",
      );
    if (tired) consequences.push("Asha’s limit " + limit + " kg");
    info(
      "Fly hungry  ·  " + consequences.join("  ·  "),
      head + 26,
      warning,
      15,
    );
    if (excess) {
      const y = head + 58;
      info(
        "Abandon at least " + excess + " kg",
        y,
        gold,
        17,
        mid,
        pages > 1 ? width - 124 : width - 30,
      );
      if (pages > 1) {
        const turn = (n: number) => () => {
          this.page += n;
          refresh();
        };
        p.button("‹", left, y - 20, 44, 40, this.page ? turn(-1) : null);
        p.button(
          "›",
          right - 44,
          y - 20,
          44,
          40,
          this.page + 1 < pages ? turn(1) : null,
        );
      }
      const start = this.page * rows;
      items.slice(start, start + rows).forEach((i, row) => {
        const cy = y + 49 + row * 50;
        const count = this.drop[i],
          aboard = g.cargo[i] - count;
        const adjust = (n: number) => () => {
          this.drop[i] += n;
          refresh();
        };
        const needed = g.job?.good === i ? g.job.quantity : 0;
        p.icon(goods[i], left + 12, cy, 23);
        p.text(goods[i], left + 32, cy - 8, 19, cream, "left");
        p.text(
          weight[i] +
            " kg each  ·  " +
            aboard +
            " left" +
            (needed ? " / " + needed + " due" : ""),
          left + 32,
          cy + 11,
          14,
          aboard < needed ? warning : gold,
          "left",
          "Assistant",
          0,
          600,
          width - 194,
        );
        p.button(
          "−",
          right - 126,
          cy - 22,
          44,
          44,
          count ? adjust(-1) : null,
          false,
          "Keep " + i,
        );
        p.text(String(count), right - 63, cy, 21, count ? warning : cream);
        p.button(
          "+",
          right - 44,
          cy - 22,
          44,
          44,
          shed < excess && count < disposable(g, i) ? adjust(1) : null,
          false,
          "Drop " + i,
        );
      });
      info(
        load(g) -
          shed +
          " / " +
          limit +
          " kg   ·   Loss " +
          money(abandonCost(g, this.drop)),
        bottom - 111,
        shed >= excess ? "#a8e0c6" : warning,
      );
    }
    const job = g.job;
    const short =
      job &&
      job.good !== null &&
      g.cargo[job.good] - this.drop[job.good] < job.quantity
        ? goods[job.good]
        : null;
    const late = job && g.day + 2 > job.due;
    const note = late
      ? "Foraging misses the delivery deadline"
      : short
        ? "Short of " + short + " for delivery"
        : "Foraging feeds both and keeps all cargo";
    info(note, bottom - 88, short || late ? warning : cream, 15);
    const bw = (right - left - 10) / 2;
    for (const i of [0, 1]) {
      const x = i ? right - bw : left;
      info(
        "Arrive " + date({ day: g.day + 2 - i }, false),
        bottom - 64,
        gold,
        15,
        x + bw / 2,
        bw,
      );
    }
    p.button(
      "Forage +1 day",
      left,
      bottom - 50,
      bw,
      44,
      () => resolve(),
      false,
      "Forage",
    );
    p.button(
      excess ? "Drop & fly" : "Press on",
      right - bw,
      bottom - 50,
      bw,
      44,
      shed >= excess ? () => resolve(this.drop) : null,
      true,
      "Press on",
    );
  }
}
