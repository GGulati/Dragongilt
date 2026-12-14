import { deliveries, objective } from "./quests";
import {
  abandonCost,
  disposable,
  missesDelivery,
  moraleStep,
  deliveriesAfterDrop,
  shortage,
} from "./crew";
import { date, goods, load, money, weight, type Game } from "./game";
import { cream, gold, ink, type GoodsArt, type Paint } from "./paint";

const brown = "#432817",
  seal = "#8a2e22";
type Lot = { good: number; marked: boolean };

function caption(
  p: Paint,
  text: string,
  x: number,
  y: number,
  width: number,
  color = cream,
  size = 16,
  align: CanvasTextAlign = "center",
) {
  p.text(text, x, y, size, color, align, "Assistant", 0, 600, width);
}

function courseCard(
  p: Paint,
  art: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  name: string,
  arrival: string,
  effect: string,
  detail: string,
  run: () => void,
) {
  const { c } = p;
  const hot = p.hit(name, x, y, w, h, run);
  const compact = h < 170;
  c.save();
  p.frame(x, y, w, h, ink, gold, 10);
  c.clip();
  if (art.naturalWidth) {
    const scale = Math.max(w / art.naturalWidth, h / art.naturalHeight);
    const dw = art.naturalWidth * scale,
      dh = art.naturalHeight * scale;
    c.drawImage(art, x + (w - dw) / 2, y + (h - dh) * 0.35, dw, dh);
  }
  const gradient = c.createLinearGradient(0, y, 0, y + h);
  gradient.addColorStop(0, "#071020ea");
  gradient.addColorStop(
    compact ? 0.24 : 0.31,
    compact ? "#07102077" : "#0710200c",
  );
  gradient.addColorStop(0.78, "#050d19cc");
  gradient.addColorStop(1, "#050d19fc");
  c.fillStyle = gradient;
  c.fillRect(x, y, w, h);
  c.restore();
  if (hot) p.frame(x + 3, y + 3, w - 6, h - 6, "#edca8314", gold);
  const left = x + (compact ? 14 : 20),
    bottom = y + h;
  const titleY = bottom - (compact ? 73 : 96);
  p.small(
    "Arrive " + arrival,
    left,
    y + (compact ? 17 : 27),
    13,
    cream,
    "left",
    1.5,
  );
  p.text(name, left, titleY, compact ? 24 : w > 390 ? 35 : 30, cream, "left");
  p.ring(x + w - 36, titleY, 18, gold, hot ? gold : ink);
  p.icon("arrow", x + w - 36, titleY, 20, hot ? ink : gold);
  caption(
    p,
    effect,
    left,
    bottom - (compact ? 42 : 58),
    w - 36,
    gold,
    w > 390 ? 19 : 17,
    "left",
  );
  caption(
    p,
    detail,
    left,
    bottom - (compact ? 18 : 30),
    w - 36,
    cream,
    w > 390 ? 18 : 16,
    "left",
  );
}

export class CargoChoice {
  private coast = new Image();
  private destination = new Image();
  // Only the draft is edited. Reloading or going back leaves the save untouched.
  private lots: Lot[] = [];
  private first = 0;

  constructor(
    private game: Game,
    private art: GoodsArt,
    private redraw: () => void,
    private tick: () => void,
    private resolve: (drop?: number[]) => void,
  ) {
    this.coast.onload = this.destination.onload = redraw;
    this.coast.src = "./coast.webp";
    this.destination.src = "./" + game.flight!.to.toLowerCase() + ".webp";
  }
  back() {
    if (!this.lots.length) return;
    this.lots = [];
    this.first = 0;
    this.tick();
    this.redraw();
  }
  draw(p: Paint) {
    p.c.fillStyle = this.lots.length ? "#08101dbd" : "#080f1bee";
    p.c.fillRect(0, 0, p.w, p.h);
    if (this.lots.length) this.hold(p);
    else this.courses(p);
  }
  private courses(p: Paint) {
    const g = this.game,
      to = g.flight!.to,
      { hungry, tired, excess, limit } = shortage(g);
    const { w, h } = p,
      mid = w / 2;
    const split = w >= 600 && w > h * 0.96;
    const short = h < 490;
    const gap = short ? 10 : 18;
    const head = short ? 70 : 144;
    const width = split
      ? Math.min(470, (w - 3 * gap) / 2)
      : Math.min(468, w - 32);
    const height = split
      ? Math.min(345, h - head - 24)
      : Math.min(280, (h - head - gap - 20) / 2);
    const top = (h - head - (split ? height : height * 2 + gap)) / 2;
    const y = top + head;
    const title =
      hungry && tired
        ? "Out of provisions"
        : hungry
          ? "Out of rations"
          : "Out of goats";
    const jobs = deliveries(g);
    const timed = jobs
      .filter((q) => q.due !== undefined)
      .sort((a, b) => a.due! - b.due!);
    const first = timed[0];
    const due = first
      ? objective(first.step) +
        " by " +
        date({ day: first.due! }, false) +
        (timed.length > 1 ? "  ·  +" + (timed.length - 1) + " more" : "")
      : "A storm has added a day to the flight.";
    if (!short)
      p.small(
        date(g, false) + "   ·   A day from " + to,
        mid,
        top + 20,
        13,
        gold,
        "center",
        1.5,
      );
    p.text(title, mid, top + (short ? 17 : 64), short ? 26 : split ? 40 : 33);
    caption(
      p,
      due,
      mid,
      top + (short ? 47 : 104),
      w - 30,
      cream,
      short ? 16 : 18,
    );

    const missed = (days: number) => {
      const n = timed.filter((q) => missesDelivery(g, g.day + days, q)).length;
      return n ? "Miss " + n + (n === 1 ? " delivery." : " deliveries.") : "";
    };
    courseCard(
      p,
      this.coast,
      split ? mid - width - gap / 2 : mid - width / 2,
      y,
      width,
      height,
      "Land & forage",
      date({ day: g.day + 2 }, false),
      "Keep all cargo. Feed everyone.",
      missed(2) || "Spend one day ashore.",
      () => this.resolve(),
    );

    const loss = hungry ? Math.min(moraleStep, g.morale) : 0;
    const morale = loss ? "Lose " + loss + " morale." : "Morale unchanged.";
    const effect =
      (missed(1) ||
        (timed.some((q) => q.step.to === to)
          ? "Arrive on time."
          : "Fly hungry.")) + " ";
    const detail = excess
      ? "Choose at least " + excess + " kg to leave."
      : tired
        ? "Your load fits Asha’s " + limit + " kg limit."
        : "Keep all cargo.";
    courseCard(
      p,
      this.destination,
      split ? mid + gap / 2 : mid - width / 2,
      split ? y : y + height + gap,
      width,
      height,
      "Press on",
      date({ day: g.day + 1 }, false),
      effect + morale,
      detail,
      () => {
        if (!excess) return this.resolve(goods.map(() => 0));
        this.lots = goods.flatMap((_, good) =>
          Array.from({ length: disposable(g, good) }, () => ({
            good,
            marked: false,
          })),
        );
        this.tick();
        this.redraw();
      },
    );
  }
  private hold(p: Paint) {
    const g = this.game,
      { limit, excess, hungry } = shortage(g);
    const drop = goods.map(() => 0);
    for (const lot of this.lots) if (lot.marked) drop[lot.good]++;
    const shed = load({ cargo: drop }),
      ready = shed >= excess;
    const { w, h } = p,
      mid = w / 2;
    const compact = h < 580;
    const width = Math.min(compact ? 560 : 474, w - 24),
      left = mid - width / 2;
    const head = compact ? 64 : 119,
      foot = compact ? 60 : 87;
    const actions = compact ? 66 : 150;
    // Prefer the three-by-three hold on phones, using wider rows in landscape.
    const available = h - actions - head - foot - 12;
    const maxRows = Math.floor(available / 64);
    const maxCols = Math.floor((width - 32) / 68);
    const cols =
      this.lots.length <= 9
        ? Math.min(maxCols, Math.max(3, Math.ceil(this.lots.length / maxRows)))
        : maxCols;
    const rows = Math.min(Math.ceil(this.lots.length / cols), maxRows);
    const cell = Math.min(
      (width - 32) / cols,
      available / rows,
      compact ? 84 : 108,
    );
    const size = cols * rows,
      pages = Math.ceil(this.lots.length / size);
    const page = Math.floor(this.first / size);
    const height = head + foot + rows * cell;
    const top = (h - height - actions) / 2,
      bottom = top + height;
    p.frame(left, top, width, height, "#f5dfb7", "#986535", 10);
    p.frame(
      left + 7,
      top + 7,
      width - 14,
      height - 14,
      "transparent",
      "#9c6a3c89",
    );
    const title =
      shed === 0
        ? "Mark " + excess + " kg to leave"
        : ready
          ? shed + " kg marked"
          : "Mark " + (excess - shed) + " kg more";
    const ty = top + (compact ? 25 : 58);
    if (!compact)
      p.small("Cargo   ·   " + g.flight!.to, mid, top + 26, 13, "#864623");
    p.text(
      title,
      mid,
      ty,
      compact ? 22 : 30,
      brown,
      "center",
      "EB Garamond",
      0,
      400,
      width - (pages > 1 ? 124 : 32),
    );
    caption(
      p,
      "Tap to mark or restore a lot." +
        (pages > 1 ? "   " + (page + 1) + " / " + pages : ""),
      mid,
      ty + (compact ? 22 : 31),
      width - 110,
      brown,
      compact ? 14 : 16,
    );
    if (pages > 1) {
      for (const direction of [-1, 1]) {
        const x = mid + direction * (width / 2 - 34);
        const target = page + direction;
        const enabled = target >= 0 && target < pages;
        const hot =
          enabled &&
          p.hit(
            direction === 1 ? "Next lots" : "Previous lots",
            x - 22,
            ty - 13,
            44,
            44,
            () => {
              this.first = target * size;
              this.tick();
              this.redraw();
            },
          );
        p.ring(
          x,
          ty + 9,
          18,
          enabled ? brown : "#aa926f",
          hot ? gold : "transparent",
        );
        p.line(
          x - direction * 4,
          ty + 2,
          x + direction * 3,
          ty + 9,
          enabled ? brown : "#aa926f",
          2,
        );
        p.line(
          x - direction * 4,
          ty + 16,
          x + direction * 3,
          ty + 9,
          enabled ? brown : "#aa926f",
          2,
        );
      }
    }
    p.line(
      left + 24,
      top + head - 3,
      left + width - 24,
      top + head - 3,
      "#b3884c",
    );
    const orders = deliveriesAfterDrop(g, drop);
    // Reassign seals to spare lots across the whole hold, including other pages.
    const sealed = new Set(
      orders.flatMap((delivery) =>
        this.lots
          .filter((lot) => lot.good === delivery.good && !lot.marked)
          .slice(0, delivery.quantity),
      ),
    );
    this.lots.slice(page * size, (page + 1) * size).forEach((lot, i) => {
      const cx = mid + ((i % cols) - (cols - 1) / 2) * cell;
      const cy = top + head + (Math.floor(i / cols) + 0.5) * cell;
      const r = Math.min(cell * 0.34, (cell - 23) / 2);
      const id = "Lot " + (page * size + i);
      const hot =
        (lot.marked || !ready) &&
        p.hit(id, cx - cell / 2, cy - cell / 2, cell, cell, () => {
          lot.marked = !lot.marked;
          this.tick();
          this.redraw();
        });
      this.art.draw(p, lot.good, cx, cy - 6, r);
      if (hot) p.ring(cx, cy - 6, r + 3, seal);
      if (lot.marked) {
        p.ring(cx, cy - 6, r, seal, "#71221ac2");
        const d = r * 0.39;
        p.line(cx - d, cy - 6 - d, cx + d, cy - 6 + d, cream, 3);
        p.line(cx - d, cy - 6 + d, cx + d, cy - 6 - d, cream, 3);
      } else if (sealed.has(lot)) {
        p.ring(cx + r * 0.7, cy + r * 0.55, 11, gold, seal);
        p.icon("letter", cx + r * 0.7, cy + r * 0.55, 14, cream);
      }
      caption(p, weight[lot.good] + " kg", cx, cy + r + 3, cell, brown, 14);
    });
    const sy = bottom - (compact ? 43 : 60);
    p.line(
      left + 24,
      bottom - foot + 2,
      left + width - 24,
      bottom - foot + 2,
      "#b3884c",
    );
    let note = "Asha can carry " + limit + " kg until landing.";
    if (orders.length) {
      const short = orders.filter((o) => o.short);
      note = (short.length ? short : orders)
        .map(
          (o) =>
            goods[o.good] +
            " " +
            (o.short
              ? o.short + " short"
              : o.remaining + "/" + o.quantity + " aboard"),
        )
        .join("  ·  ");
    }
    caption(
      p,
      note,
      mid,
      sy,
      width - 32,
      orders.some((o) => o.short) ? seal : brown,
      compact ? 15 : 17,
    );
    caption(
      p,
      "Aboard " +
        (load(g) - shed) +
        " / " +
        limit +
        " kg    ·    Loss " +
        money(abandonCost(g, drop)),
      mid,
      bottom - (compact ? 21 : 28),
      width - 32,
      brown,
      compact ? 16 : 19,
    );
    if (!compact)
      caption(
        p,
        "Arrive " +
          date({ day: g.day + 1 }, false) +
          (hungry && g.morale > 0
            ? "   ·   −" + Math.min(g.morale, moraleStep) + " morale"
            : ""),
        mid,
        bottom + 27,
        width,
      );
    const label = shed ? "Drop " + shed + " kg & fly" : "Drop & fly";
    p.button(
      label,
      compact ? left + 108 : left + 8,
      bottom + (compact ? 10 : 49),
      width - (compact ? 108 : 16),
      compact ? 48 : 52,
      ready ? () => this.resolve(drop) : null,
      true,
    );
    if (compact) p.button("Back", left, bottom + 10, 98, 48, () => this.back());
    else {
      const hot = p.hit("Back", left, bottom + 102, width, 48, () =>
        this.back(),
      );
      caption(
        p,
        "‹   Back to courses",
        mid,
        bottom + 126,
        width,
        hot ? cream : gold,
        18,
      );
    }
  }
}
