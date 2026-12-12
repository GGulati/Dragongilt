import {
  goods,
  quote,
  limit,
  trade,
  capacity,
  weight,
  load,
  rations,
  goats,
  type Game,
} from "./game";
import { Paint, cream, gold, ink } from "./paint";
import type { Cue } from "./audio";

type Order = { i: number; sell: boolean; quantity: number };
const money = (amount: number) => "£" + amount.toLocaleString("en-GB");
const daysLabel = (n: number) => n + " flight day" + (n === 1 ? "" : "s");

export class Market {
  private order?: Order;
  private undoState?: Pick<Game, "cash" | "cargo" | "log">;
  constructor(
    private game: Game,
    private redraw: () => void,
    private change: () => void,
    private play: (cue: Cue) => void,
  ) {}
  reset() {
    this.order = undefined;
    this.undoState = undefined;
  }
  private cancel() {
    this.order = undefined;
    this.redraw();
  }
  private commit() {
    const order = this.order;
    if (!order) return;
    this.cancel();
    const g = this.game;
    if (!order.quantity) return;
    const before = { cash: g.cash, cargo: [...g.cargo], log: g.log };
    if (!trade(g, order.i, order.sell, order.quantity)) return;
    this.undoState = before;
    this.play(order.sell ? "sell" : "buy");
    this.change();
  }
  private price(
    p: Paint,
    i: number,
    sell: boolean,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const max = limit(this.game, i, sell);
    const unit = quote(this.game, i, sell);
    const action = sell ? "Sell" : "Buy";
    const selected = this.order?.i === i && this.order.sell === sell;
    const q = selected ? this.order!.quantity : 1;
    const label = !q
      ? "Cancel"
      : q > 1
        ? q + " × £" + unit
        : action + " £" + unit;
    p.button(
      label,
      x,
      y,
      w,
      h,
      max ? () => this.commit() : null,
      !sell,
      action + " " + goods[i],
      {
        drag: (dx, dy) => {
          // A sideways pull previews a single order. Leaving the row discards it.
          const quantity =
            Math.abs(dy) > h / 2 + 6 || dx > w / 2
              ? 0
              : 1 +
                Math.round(
                  Math.min(
                    1,
                    Math.max(0, -dx - 14) / Math.min(120, x - 22, max * 15),
                  ) *
                    (max - 1),
                );
          if (quantity === this.order?.quantity) return;
          if (this.order) this.play("tick");
          this.order = { i, sell, quantity };
          this.redraw();
        },
        cancel: () => this.cancel(),
      },
    );
  }
  draw(
    p: Paint,
    market: boolean,
    left: number,
    right: number,
    y: number,
    ph: number,
  ) {
    const g = this.game,
      mid = (left + right) / 2,
      w = right - left;
    const tight = ph < 414,
      top = y + (tight ? 87 : 108),
      bottom = y + ph - (tight ? 32 : 52);
    const spacing = (bottom - top) / goods.length;
    p.text(
      g.port +
        "   ·   " +
        money(g.cash) +
        "   ·   " +
        load(g) +
        " / " +
        capacity +
        " lb",
      mid,
      y + (tight ? 70 : 83),
      w < 300 ? 17 : 19,
      gold,
    );
    p.line(left, top - 4, right, top - 4, "#d0b77942");
    let row = 0;
    goods.forEach((good, i) => {
      if (!market && !g.cargo[i]) return;
      const cy = top + spacing * (row++ + 0.5);
      const small = w < 300;
      const bw = Math.min((w - (small ? 122 : 136)) / 2, 101),
        bh = Math.min(46, spacing - 5);
      if (row > 1)
        p.line(left, cy - spacing / 2, right, cy - spacing / 2, "#d0b77926");
      const diameter = Math.min(spacing - 6, small ? 29 : w < 360 ? 34 : 40);
      const cx = left + diameter / 2;
      p.ring(cx, cy, diameter / 2, "#d0b77965", "#0b1421");
      p.icon(good, cx, cy, diameter * 0.7);
      const tx = left + diameter + (small ? 6 : 9);
      p.text(
        good,
        tx,
        cy - (tight ? 7 : 9),
        tight || small ? 17 : w < 360 ? 19 : 21,
        cream,
        "left",
      );
      const meta = market
        ? weight[i] + " lb  ·  " + g.cargo[i] + " held"
        : g.cargo[i] * weight[i] + " lb total";
      p.text(
        meta,
        tx,
        cy + (tight ? 9 : 11),
        tight || small ? 12 : 14,
        "#c5ced5",
        "left",
        "Assistant",
      );
      if (market) {
        this.price(p, i, false, right - 2 * bw - 6, cy - bh / 2, bw, bh);
        this.price(p, i, true, right - bw, cy - bh / 2, bw, bh);
      } else {
        p.text("× " + g.cargo[i], right - 6, cy, 22, gold, "right");
      }
    });
    if (!row) p.text("Your hold is empty", mid, (top + bottom) / 2, 22);
    else if (!market && row < goods.length) {
      const line = top + row * spacing;
      p.line(left, line, right, line, "#d0b77955");
      p.text(
        capacity - load(g) + " lb free",
        right - 6,
        line + spacing / 2,
        17,
        gold,
        "right",
      );
    }
    p.line(left, bottom + 1, right, bottom + 1, "#d0b77955");
    const days = Math.min(g.cargo[rations], g.cargo[goats]);
    const cy = (bottom + y + ph) / 2;
    if (market && this.order) {
      const { quantity: q, i, sell } = this.order;
      const total = q * quote(g, i, sell);
      const food = i === goats || i === rations;
      const range = food
        ? Math.min(
            g.cargo[i] + (sell ? -q : q),
            g.cargo[i === goats ? rations : goats],
          )
        : days;
      p.text(
        q
          ? (sell ? "Sell " : "Buy ") +
              q +
              " × " +
              goods[i] +
              " · " +
              money(total) +
              (food ? " · " + range + "d food" : "")
          : "Release to cancel",
        mid,
        cy,
        w < 310 ? 15 : 17,
        food && !range ? "#ffb48f" : gold,
      );
    } else if (market && this.undoState) {
      p.text(g.log[0], left, cy, w < 310 ? 15 : 17, "#abe0bf", "left");
      p.button(
        "Undo",
        right - 70,
        cy - (tight ? 14 : 21),
        70,
        tight ? 26 : 40,
        () => {
          if (!this.undoState) return;
          Object.assign(g, this.undoState);
          this.reset();
          this.play("tick");
          this.change();
        },
      );
    } else {
      p.text(
        market
          ? "Tap for one · Drag left for more"
          : days
            ? "Food for " + daysLabel(days)
            : "Stock both foods to fly",
        mid,
        cy,
        tight ? 15 : 18,
        market || days ? gold : "#ffb48f",
      );
    }
  }
}
