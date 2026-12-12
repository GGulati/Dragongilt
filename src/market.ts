import {
  goods,
  quote,
  limit,
  trade,
  capacity,
  weight,
  load,
  rations,
  livestock,
  type Game,
} from "./game";
import { Paint, cream, gold, ink } from "./paint";
import type { Cue } from "./audio";

type Order = { i: number; sell: boolean; quantity: number; max: number };
const money = (amount: number) => "£" + amount.toLocaleString("en-GB");
const daysLabel = (n: number) => n + " flight day" + (n === 1 ? "" : "s");

export class Market {
  private order?: Order;
  private receipt = "";
  constructor(
    private game: Game,
    private redraw: () => void,
    private change: () => void,
    private play: (cue: Cue) => void,
  ) {}
  reset() {
    this.order = undefined;
    this.receipt = "";
  }
  get item() {
    return this.order && goods[this.order.i];
  }
  get title() {
    if (!this.order) return;
    return (this.order.sell ? "Sell " : "Buy ") + goods[this.order.i];
  }
  cancel() {
    this.order = undefined;
    this.redraw();
  }
  private start(i: number, sell: boolean) {
    const max = limit(this.game, i, sell);
    if (!max) return;
    this.order = { i, sell, quantity: 1, max };
    this.receipt = "";
    this.play("open");
    this.redraw();
  }
  private set(value: number) {
    const order = this.order;
    if (!order) return;
    const next = Math.max(1, Math.min(order.max, Math.round(value)));
    if (next === order.quantity) return;
    order.quantity = next;
    this.play("tick");
    this.redraw();
  }
  private step(by: number) {
    if (this.order) this.set(this.order.quantity + by);
  }
  private confirm() {
    if (!this.order) return;
    const { i, sell, quantity } = this.order;
    if (!trade(this.game, i, sell, quantity)) return;
    this.receipt = this.game.log[0];
    this.order = undefined;
    this.play(sell ? "sell" : "buy");
    this.change();
  }
  key(key: string) {
    if (!this.order) return false;
    switch (key) {
      case "ArrowLeft":
      case "-":
        this.step(-1);
        break;
      case "ArrowRight":
      case "+":
        this.step(1);
        break;
      case "Home":
        this.set(1);
        break;
      case "End":
        this.set(this.order.max);
        break;
      case "Enter":
        this.confirm();
        break;
      case "Escape":
        this.cancel();
        break;
      default:
        return false;
    }
    return true;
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
    if (this.order) {
      this.ticket(p, this.order, left, right, y, ph);
      return;
    }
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
    goods.forEach((good, i) => {
      const cy = top + spacing * (i + 0.5);
      const small = w < 300;
      const bw = Math.min((w - (small ? 122 : 136)) / 2, 101),
        bh = Math.min(46, spacing - 5);
      if (i)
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
      if (market)
        p.button(
          "Buy £" + quote(g, i),
          right - 2 * bw - 6,
          cy - bh / 2,
          bw,
          bh,
          limit(g, i, false) ? () => this.start(i, false) : null,
          true,
          "Buy " + good,
        );
      else p.text("× " + g.cargo[i], right - 1.5 * bw, cy, 20);
      p.button(
        "Sell £" + quote(g, i, true),
        right - bw,
        cy - bh / 2,
        bw,
        bh,
        g.cargo[i] ? () => this.start(i, true) : null,
        false,
        "Sell " + good,
      );
    });
    p.line(left, bottom + 1, right, bottom + 1, "#d0b77955");
    const days = Math.min(g.cargo[rations], g.cargo[livestock]);
    const message =
      this.receipt ||
      (days ? "Food for " + daysLabel(days) : "Stock both foods to fly");
    p.text(
      message,
      mid,
      (bottom + y + ph) / 2,
      tight ? 15 : 18,
      this.receipt ? "#abe0bf" : days ? gold : "#ffb48f",
    );
  }
  private ticket(
    p: Paint,
    { i, sell, quantity: q, max }: Order,
    left: number,
    right: number,
    y: number,
    ph: number,
  ) {
    const g = this.game,
      w = right - left,
      mid = (left + right) / 2;
    const unit = quote(g, i, sell),
      total = q * unit,
      delta = sell ? -q : q;
    const tight = ph < 414,
      step = tight ? 39 : 46;
    const first = y + (tight ? 49 : 63),
      bottom = y + ph - (tight ? 54 : 70);
    const at = (ratio: number) => first + (bottom - first) * ratio;
    const food = i === rations || i === livestock;
    p.text(
      money(unit) +
        " per lot   ·   " +
        weight[i] +
        " lb   ·   " +
        g.cargo[i] +
        " held",
      mid,
      at(0.09),
      tight ? 17 : 20,
      gold,
    );
    const cy = at(0.28);
    p.button(
      "−",
      left,
      cy - step / 2,
      step,
      step,
      q > 1 ? () => this.step(-1) : null,
    );
    p.button(
      "+",
      right - step,
      cy - step / 2,
      step,
      step,
      q < max ? () => this.step(1) : null,
    );
    p.text(q + " " + (q === 1 ? "lot" : "lots"), mid, cy + 2, tight ? 27 : 34);
    const sy = at(0.47),
      x = left + 11,
      end = right - 11;
    const dot = x + (end - x) * (max === 1 ? 0 : (q - 1) / (max - 1));
    p.line(x, sy, end, sy, "#495566", 5);
    p.line(x, sy, dot, sy, gold, 5);
    p.ring(dot, sy, 11, cream, gold);
    p.diamond(dot, sy, 7, ink);
    if (max > 1)
      p.hits.push({
        id: "Quantity",
        x,
        y: sy - 19,
        w: end - x,
        h: 38,
        run: () => {},
        drag: (f) => this.set(1 + f * (max - 1)),
      });
    const bw = (w - 16) / 3;
    const quick = [
      ["One", 1],
      ["Half", Math.max(1, Math.floor(max / 2))],
      ["Max " + max, max],
    ] as const;
    quick.forEach(([label, n], idx) => {
      p.button(
        label,
        left + idx * (bw + 8),
        at(0.65) - (tight ? 17 : 21),
        bw,
        tight ? 34 : 42,
        () => this.set(n),
        q === n && quick.findIndex(([, value]) => value === q) === idx,
      );
    });
    const cash = g.cash - delta * unit,
      after = load(g) + delta * weight[i];
    p.text(
      money(cash) + " left   ·   " + after + " / " + capacity + " lb",
      mid,
      at(0.83),
      tight ? 16 : 19,
    );
    const crew = g.cargo[rations] + (i === rations ? delta : 0);
    const dragon = g.cargo[livestock] + (i === livestock ? delta : 0);
    const days = Math.min(crew, dragon);
    const note = food
      ? crew + " rations  ·  " + dragon + " livestock  ·  " + daysLabel(days)
      : capacity - after + " lb free after trade";
    p.text(
      note,
      mid,
      at(0.93),
      tight ? 14 : 16,
      food && !days ? "#ffb48f" : gold,
      "center",
      "Assistant",
    );
    const cancel = w * 0.32;
    p.button("Cancel", left, bottom, cancel, step, () => this.cancel());
    p.button(
      (sell ? "Sell" : "Buy") + " for " + money(total),
      left + cancel + 9,
      bottom,
      w - cancel - 9,
      step,
      () => this.confirm(),
      true,
      "Confirm",
    );
  }
}
