import { reserved } from "./pricing";
import { Mail } from "./mail";
import { entrusted } from "./freight";
import { average, orderTotal } from "./economy";
import {
  goods,
  money,
  holdLabel,
  date,
  quote,
  limit,
  trade,
  provision,
  weight,
  grain,
  goats,
  route,
  type Game,
  type Port,
} from "./game";
import { GoodsArt, Paint, cream, gold, ink } from "./paint";
import type { Cue } from "./audio";

// Pair staples with high-value goods. Port quotes change independently
// of the catalogue and the persisted cargo indices.
const shelves = [
  "Grain",
  "Indigo",
  "Goats",
  "Chrysalisk",
  "Cotton",
  "Pepper",
  "Iron",
  "Cloth",
  null,
  "Cinnamon",
] as const;
const marketSlots = shelves.map((name) =>
  name === null ? null : goods.indexOf(name),
);

type Order = { i: number; quantity: number };
const daysLabel = (n: number) => n + " day" + (n === 1 ? "" : "s");
const brown = "#342320",
  dark = "#39231a",
  mint = "#a9e1c7",
  coral = "#ffac85";
const rule = "#dabb7d66";

function label(
  p: Paint,
  text: string,
  x: number,
  y: number,
  size: number,
  color = cream,
  align: CanvasTextAlign = "center",
) {
  p.text(text, x, y, size, color, align, "Assistant", 0, 600);
}

export class Market {
  private mail: Mail;
  private order?: Order;
  private cargoPage = 0;
  private offset = 0;
  private bounds = { x: 0, w: 0, top: 0, bottom: 0, max: 0 };

  canPan(x: number, y: number) {
    const b = this.bounds;
    return (
      b.max > 0 && x >= b.x && x <= b.x + b.w && y >= b.top && y < b.bottom
    );
  }
  scroll(delta: number, pages = false) {
    const { top, bottom, max } = this.bounds;
    const distance = pages ? delta * (bottom - top - 32) : delta;
    const offset = Math.max(0, Math.min(max, this.offset + distance));
    if (offset === this.offset) return;
    this.offset = offset;
    this.redraw();
  }
  private undoState?: Pick<Game, "cash" | "cargo" | "log" | "books">;

  constructor(
    private game: Game,
    private art: GoodsArt,
    private redraw: () => void,
    private change: () => void,
    private play: (cue: Cue) => void,
  ) {
    this.mail = new Mail(redraw, () => {
      this.play("work");
      this.change();
    });
  }

  reset() {
    this.mail.reset();
    this.cargoPage = 0;
    this.offset = 0;
    this.order = undefined;
    this.undoState = undefined;
  }

  private transact(action: () => boolean, cue: "buy" | "sell") {
    const g = this.game;
    const before = {
      cash: g.cash,
      cargo: [...g.cargo],
      log: g.log,
      books: structuredClone(g.books),
    };
    if (!action()) return;
    this.order = undefined;
    this.undoState = before;
    this.play(cue);
    this.change();
  }

  private select(i: number, quantity: number) {
    if (this.order?.i === i && this.order.quantity === quantity) return;
    this.order = { i, quantity };
    this.play("tick");
    this.redraw();
  }

  private slider(
    p: Paint,
    i: number,
    quantity: number,
    max: number,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const left = x + 20,
      right = x + w - 20,
      cy = y + h / 2;
    const active = this.order?.i === i;
    const center =
      max > 1 ? left + ((right - left) * (quantity - 1)) / (max - 1) : left;
    if (max > 1) {
      const before = this.order;
      p.hits.push({
        id: "Quantity " + goods[i],
        x,
        y,
        w,
        h,
        drag: (px) => {
          const step = Math.round(((px - left) / (right - left)) * (max - 1));
          this.select(i, Math.min(max, Math.max(1, 1 + step)));
        },
        cancel: () => {
          this.order = before;
          this.redraw();
        },
        run: () => {},
      });
    }
    const track = active ? "#18594c" : "#74462c";
    p.line(left, cy, right, cy, "#aa8052", 5);
    p.line(left, cy, center, cy, track, 5);
    if (max > 1 && max <= 11)
      for (let n = 1; n < max - 1; n++) {
        const px = left + (n * (right - left)) / (max - 1);
        p.line(px, cy - 2, px, cy + 2, "#fce7be", 1);
      }
    p.diamond(right, cy, 8, max > 1 ? track : "#aa8052");
    p.ring(center, cy, 14, "#ffecbf", max > 1 ? track : "#9c7d5c");
    label(p, String(quantity), center, cy, 16, cream);
  }

  private price(
    p: Paint,
    i: number,
    sell: boolean,
    quantity: number,
    max: number,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const action = sell ? "Sell" : "Buy";
    const id = action + " " + goods[i];
    const enabled = quantity <= max;
    const hot =
      enabled &&
      p.hit(id, x, y, w, h, () =>
        this.transact(
          () => trade(this.game, i, sell, quantity),
          sell ? "sell" : "buy",
        ),
      );
    const fill = !enabled
      ? "#e1c699"
      : sell
        ? hot
          ? "#fff0c8"
          : "#f8dfad"
        : hot
          ? "#954d31"
          : "#733e2c";
    p.frame(x, y, w, h, fill, enabled ? "#a17748" : "#c8aa7f", 4);
    const color = !enabled ? "#83674b" : sell ? "#683621" : cream;
    const soldOut = !sell && !this.game.books.stock[this.game.port][i];
    const size = w < 77 ? 13 : w < 95 ? 15 : 17;
    const mid = x + w / 2,
      cy = y + h / 2;
    if (!sell && reserved(this.game.region.cities[this.game.port], i))
      label(p, "Reserved", mid, cy, 13, color);
    else if (soldOut) label(p, "Sold out", mid, cy, size, color);
    else if (quantity === 1) {
      p.text(
        action + " " + money(quote(this.game, i, sell)),
        mid,
        cy,
        size,
        color,
        "center",
        "Assistant",
        0,
        600,
        w - 6,
      );
    } else {
      label(
        p,
        enabled ? action + " " + quantity : action,
        mid,
        cy - 9,
        14,
        color,
      );
      const price = enabled
        ? money(orderTotal(this.game, i, sell, quantity))
        : max
          ? "Max " + max
          : "—";
      p.text(
        price,
        mid,
        cy + 9,
        16,
        color,
        "center",
        "Assistant",
        0,
        700,
        w - 6,
      );
    }
  }

  private paper(p: Paint, x: number, y: number, w: number, h: number) {
    const paper = p.c.createLinearGradient(0, y, 0, y + h);
    paper.addColorStop(0, "#fae7c1");
    paper.addColorStop(0.65, "#f5deae");
    paper.addColorStop(1, "#d5ad76");
    p.frame(x, y, w, h, paper, "#8f6235", 7);
    p.frame(x + 4, y + 4, w - 8, h - 8, "transparent", "#ac7b4899", 4);
  }

  private card(
    p: Paint,
    i: number,
    market: boolean,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const n = this.game.cargo[i],
      center = x + w / 2;
    const title = goods[i] + " (" + weight[i] * (market ? 1 : n) + " kg)";
    const stock = this.game.books.stock[this.game.port][i];
    const inset = h < 140 ? 4 : 7;
    let body = h;
    if (market) {
      const quantity = this.order?.i === i ? this.order.quantity : 1;
      const buy = limit(this.game, i, false),
        sell = limit(this.game, i, true);
      const bw = (w - inset * 2 - 4) / 2;
      const sh = h >= 140 ? 43 : 35;
      const buttonY = y + h - 44 - inset;
      body = buttonY - y - sh;
      this.slider(
        p,
        i,
        quantity,
        Math.max(buy, sell),
        x + inset,
        buttonY - sh,
        w - inset * 2,
        sh,
      );
      this.price(p, i, false, quantity, buy, x + inset, buttonY, bw, 44);
      this.price(
        p,
        i,
        true,
        quantity,
        sell,
        x + w - inset - bw,
        buttonY,
        bw,
        44,
      );
    }
    const compact = market || body < 86;
    const radius = compact
      ? Math.min(38, body / 2 - 4, w * 0.174)
      : Math.min((body - 52) / 2, w * 0.275);
    const cx = compact ? x + radius + 9 : center,
      cy = compact ? y + body / 2 : y + (body - 36) / 2;
    this.art.draw(p, i, cx, cy, radius);
    const infoX = compact ? cx + radius + 8 : center;
    const infoY = compact ? cy : y + body - 23;
    const align = compact ? "left" : "center";

    const locked = entrusted(this.game, i);
    const meta = market
      ? stock + " left"
      : locked
        ? locked + " of " + n + " for delivery"
        : "Avg cost " + money(Math.round(10 * average(this.game, i)) / 10);
    const max = compact
      ? x + w - infoX - (n && !market && w >= 202 ? 45 : 8)
      : w - 14;
    p.text(
      title,
      infoX,
      infoY - (compact ? 8 : 10),
      compact ? (w < 180 ? 15 : w < 240 ? 17 : 21) : w < 210 ? 20 : 23,
      dark,
      align,
      "EB Garamond",
      0,
      400,
      max,
    );
    p.text(
      meta,
      infoX,
      infoY + 10,
      compact && w < 240 ? 14 : w < 200 ? 15 : 16,
      "#664126",
      align,
      "Assistant",
      0,
      600,
      max,
    );
    if (n) {
      const bw = compact ? 30 : Math.min(44, w * 0.21);
      const underIcon = compact && (market || w < 202);
      const bx = underIcon ? cx - bw / 2 : x + w - bw - (compact ? 9 : 20),
        by = underIcon ? cy + radius - 13 : y + 10;
      const badgeHeight = compact ? 16 : 24;
      p.frame(bx, by, bw, badgeHeight, "#523322", "#ac7444", 4);
      label(p, "× " + n, bx + bw / 2, by + badgeHeight / 2, compact ? 12 : 15);
    }
  }

  private banner(
    p: Paint,
    market: boolean,
    x: number,
    y: number,
    w: number,
    h: number,
    close: () => void,
  ) {
    const { c } = p;
    const g = this.game;
    const shade = c.createLinearGradient(x, y, x + w, y);
    shade.addColorStop(0, "#0b0d19f2");
    shade.addColorStop(0.6, "#110f1730");
    shade.addColorStop(1, "#110f1755");
    c.fillStyle = shade;
    c.fillRect(x, y, w, h);
    const title = market ? "Market" : "Inventory";
    const location = g.port + ", " + date(g);
    c.shadowColor = "#090b0e";
    c.shadowBlur = 5;
    if (market) {
      const leftWidth = w - 70;
      p.text(
        h >= 56 ? g.port + " Market" : "Market",
        x + 13,
        y + h * 0.32,
        Math.min(31, h * 0.4),
        cream,
        "left",
        "EB Garamond",
        0,
        500,
        leftWidth,
      );
      const { law, order } = g.region.cities[g.port];
      const notice = order
        ? goods[order.good] +
          " reserved" +
          (law === "Open trade" || law === goods[order.good] + " reserved"
            ? ""
            : " · " + law)
        : law;
      p.text(
        (leftWidth > 216 ? date(g, false) + "   ·   " : "") + notice,
        x + 13,
        y + h * 0.75,
        h >= 56 ? 16 : 13,
        gold,
        "left",
        "Assistant",
        0,
        600,
        leftWidth,
      );
    } else if (h >= 56) {
      p.pair(
        g.port,
        date(g),
        x + 16,
        x + Math.min(238, w - 56),
        y + h * 0.26,
        h < 75 ? 14 : 16,
        gold,
        cream,
        0.43,
      );
      p.text(
        title,
        x + 15,
        y + h * 0.67,
        Math.min(46, h * 0.46),
        cream,
        "left",
      );
    } else {
      p.text(title, x + 13, y + h / 2 + 1, 25, cream, "left");
      label(
        p,
        w > 475 ? location : g.port,
        x + 123,
        y + h / 2,
        14,
        cream,
        "left",
      );
    }
    c.shadowBlur = 0;
    const right = x + w - 27,
      cy = y + Math.min(h / 2, 29);
    const hot = p.hit("Close", right - 23, cy - 22, 46, 44, close);
    p.ring(right, cy, 17, gold, hot ? "#653e29" : "#170f10ce");
    p.icon("close", right, cy, 20, cream);
    p.line(x, y + h, x + w, y + h, gold);
  }

  private supplies(
    p: Paint,
    market: boolean,
    to: Port | null,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const g = this.game,
      trip = to ? route(g, to) : null;
    const mid = y + h * 0.24,
      small = w < 375;
    const cargo = holdLabel(g);
    const days = Math.min(g.cargo[grain], g.cargo[goats]);
    const stat = (
      icon: "cargo" | "dragon" | null,
      value: string,
      left: number,
      color = cream,
    ) => {
      if (icon) p.icon(icon, left, mid, small ? 18 : 21);
      const textX = icon ? left + (small ? 14 : 17) : left;
      const right = x + w * (!icon ? 0.297 : icon === "cargo" ? 0.654 : 1);
      p.text(
        value,
        textX,
        mid,
        small ? 17 : 20,
        color,
        "left",
        "EB Garamond",
        0,
        400,
        right - textX - 6,
      );
    };
    stat(null, money(g.cash), x + 16);
    stat("cargo", cargo, x + w * 0.34);
    if (to && trip && market && trip.cost) {
      const bw = Math.min(w * 0.32, 155),
        bx = x + w - bw - 9;
      if (trip.unavailable || trip.space || trip.cost > g.cash) {
        label(
          p,
          trip.unavailable
            ? "Low stock"
            : trip.space
              ? "Free " + trip.space + " kg"
              : "Short " + money(trip.cost - g.cash),
          bx + bw / 2,
          mid,
          15,
          coral,
        );
      } else {
        const hot = p.hit("Stock up", bx, mid - 22, bw, 44, () =>
          this.transact(() => provision(g, to), "buy"),
        );
        p.frame(bx, mid - 18, bw, 36, hot ? cream : gold, "#9e773f", 5);
        label(
          p,
          "Stock up " + money(trip.cost),
          bx + bw / 2,
          mid,
          small ? 14 : 16,
          ink,
        );
      }
    } else
      stat(
        "dragon",
        trip && !trip.cost ? "Ready" : daysLabel(days),
        x + w * 0.736,
        trip && !trip.cost ? mint : days ? cream : coral,
      );
    for (const ratio of [0.297, 0.654])
      p.line(x + w * ratio, mid - 10, x + w * ratio, mid + 10, rule);
    const gaugeWidth = w / 2 - 26,
      barY = y + h - 12;
    const slots = trip?.days ?? Math.max(4, g.cargo[grain], g.cargo[goats]);
    [grain, goats].forEach((i, j) => {
      const n = g.cargo[i],
        left = x + 16 + j * (w / 2 - 6),
        color = n < (trip?.days ?? 1) ? coral : mint;
      const ty = y + h * 0.63;
      label(
        p,
        i === grain ? "Crew grain" : "Asha’s goats",
        left,
        ty,
        small ? 14 : 16,
        cream,
        "left",
      );
      label(
        p,
        trip ? n + " / " + trip.days : daysLabel(n),
        left + gaugeWidth,
        ty,
        small ? 14 : 16,
        color,
        "right",
      );
      p.c.fillStyle = "#140d0d";
      p.c.fillRect(left, barY, gaugeWidth, 6);
      p.c.fillStyle = color;
      p.c.fillRect(left, barY, gaugeWidth * Math.min(n / slots, 1), 6);
      if (slots <= 12)
        for (let s = 1; s < slots; s++) {
          const dx = left + (gaugeWidth * s) / slots;
          p.line(dx, barY, dx, barY + 6, brown, 2);
        }
    });
  }

  private receipt(p: Paint, x: number, y: number, w: number, h: number) {
    const mid = x + w / 2,
      cy = y + h / 2;
    p.line(x + 12, y, x + w - 12, y, rule);
    const undo = () => {
      if (!this.undoState) return;
      Object.assign(this.game, this.undoState);
      this.order = undefined;
      this.undoState = undefined;
      this.play("tick");
      this.change();
    };
    if (this.undoState) {
      const profit = this.game.books.realized - this.undoState.books.realized;
      const sold = this.game.cargo.some((n, i) => n < this.undoState!.cargo[i]);
      const changed = this.game.cargo
        .map((v, i) => ({ i, count: Math.abs(v - this.undoState!.cargo[i]) }))
        .filter((v) => v.count);
      const summary =
        changed.length === 1
          ? (sold ? "Sold " : "Bought ") +
            changed[0].count +
            " × " +
            goods[changed[0].i]
          : "Bought provisions";
      p.pair(
        summary,
        money(Math.abs(this.game.cash - this.undoState.cash)),
        x + 14,
        x + w - 106,
        cy - (sold ? 9 : 0),
        w < 370 ? 15 : 17,
        mint,
        gold,
        0.66,
      );
      if (sold) {
        const cost = this.game.cash - this.undoState.cash - profit;
        const percent =
          cost > 0
            ? " (" + Math.round((Math.abs(profit) * 100) / cost) + "%)"
            : "";
        label(
          p,
          (profit < 0 ? "Loss" : "Profit") +
            percent +
            " " +
            money(Math.abs(profit)),
          x + 16,
          cy + 11,
          14,
          profit < 0 ? coral : gold,
          "left",
        );
      }
      p.button("Undo", x + w - 94, cy - 21, 80, 42, undo);
    } else {
      label(
        p,
        this.offset < this.bounds.max
          ? "Scroll for more goods ↓"
          : "Tap Buy or Sell to trade.",
        mid,
        cy,
        17,
        gold,
      );
    }
  }

  draw(p: Paint, market: boolean, to: Port | null, close: () => void) {
    if (!market && this.mail.draw(p, this.game)) return;
    const wide = p.w >= 900;
    const inset =
      market && !wide ? Math.min(180, Math.max(0, (p.h - 525) * 0.54)) : 0;
    const columns = market || p.w < 540 ? 2 : 3;
    const w = Math.min(
        wide ? p.w * 0.64 : p.w,
        market ? 690 : columns === 3 ? 710 : 490,
      ),
      h = Math.min(p.h - inset, columns === 3 ? 784 : 906);
    const x = (p.w - w) * (wide ? 0.91 : 0.5),
      y = (p.h - h + inset) / 2;
    const compact = h < (market ? 590 : 550);
    const gap = compact ? 5 : w > 500 ? 12 : 8;
    const head = compact ? 44 : Math.min(112, Math.max(58, h * 0.22 - 82));
    const info = compact ? (market ? 68 : 76) : h < 700 ? 86 : 102;
    const footer = compact ? 46 : h < 700 ? 50 : 60;
    const letters = market ? [] : this.mail.letters(this.game);
    const top = y + head + info;
    const items = market
      ? marketSlots
      : [
          ...letters,
          ...goods.map((_, i) => i).filter((i) => this.game.cargo[i]),
        ];
    const rows = Math.max(1, Math.ceil(items.length / columns));
    const paging = !market && rows * (72 + gap) + gap > y + h - top;
    const bottom = y + h - (market || paging ? footer : 0);
    const viewport = bottom - top;
    const cw = (w - gap * (columns + 1)) / columns;
    const cargoRows = Math.min(
      rows,
      Math.max(1, Math.floor((viewport - gap) / (72 + gap))),
    );
    const size = market ? items.length : columns * cargoRows;
    const pages = Math.ceil(items.length / size);
    this.cargoPage = Math.max(0, Math.min(pages - 1, this.cargoPage));
    const ch = market
      ? Math.max(172, Math.min(215, cw * 1.08, (viewport - gap) / 3 - gap))
      : Math.min((viewport - gap) / cargoRows - gap, cw * 1.08);
    const max = market ? Math.max(0, rows * (ch + gap) + gap - viewport) : 0;
    this.bounds = { x, w, top, bottom, max };
    this.offset = Math.min(this.offset, max);
    p.c.fillStyle = market ? "#10081721" : "#190c0826";
    p.c.fillRect(0, 0, p.w, p.h);
    p.hit("Backdrop", 0, 0, p.w, p.h, close);
    p.hit("Panel", x, y, w, h, () => {});
    if (market) {
      p.c.fillStyle = brown;
      p.c.fillRect(x, y, w, h);
    } else {
      // Only back occupied shelves so the open hold stays visible below them.
      const count = Math.ceil(
        Math.min(items.length - this.cargoPage * size, size) / columns,
      );
      const end = top + count * (ch + gap) + gap;
      const shade = p.c.createLinearGradient(0, top, 0, end + 40);
      shade.addColorStop(0, "#211512ea");
      shade.addColorStop(0.87, "#251310b8");
      shade.addColorStop(1, "#25131000");
      p.c.fillStyle = shade;
      p.c.fillRect(x, y + head, w, end + 40 - y - head);
      for (let row = 1; row <= count; row++) {
        const shelf = top + row * (ch + gap) + gap / 2;
        p.line(x, shelf, x + w, shelf, "#32180e", gap);
        p.line(
          x,
          shelf - gap / 2 + 1,
          x + w,
          shelf - gap / 2 + 1,
          "#bb7c42",
          2,
        );
        p.line(
          x,
          shelf + gap / 2 - 1,
          x + w,
          shelf + gap / 2 - 1,
          "#160a06",
          2,
        );
      }
      if (paging) p.frame(x, bottom, w, footer, "#211512f5", gold, 0);
    }
    this.banner(p, market, x, y, w, head, close);
    this.supplies(p, market, to, x, y + head, w, info);

    p.line(x + 12, top, x + w - 12, top, rule);
    const { c } = p;
    c.save();
    c.beginPath();
    c.rect(x, top, w, viewport);
    c.clip();
    const firstHit = p.hits.length;
    items
      .slice(this.cargoPage * size, (this.cargoPage + 1) * size)
      .forEach((i, index) => {
        if (i === null) return;
        const left = x + gap + (index % columns) * (cw + gap);
        const rowY =
          top + gap + Math.floor(index / columns) * (ch + gap) - this.offset;
        if (rowY >= bottom || rowY + ch <= top) return;
        this.paper(p, left, rowY, cw, ch);
        if (!market) {
          if (ch >= 110) {
            for (const sx of [left + 14, left + cw - 14]) {
              p.ring(sx, rowY + 14, 4, "#9e6c38", "#633a23");
              p.ring(sx, rowY + 13, 2, "#e2b65f", "#f8d692");
            }
          }
        }
        if (typeof i === "number") this.card(p, i, market, left, rowY, cw, ch);
        else this.mail.item(p, i, left, rowY, cw, ch);
      });
    c.restore();
    // Canvas clipping does not affect input. Keep scrolled-off controls
    // out of the supplies and receipt bars, even halfway through a card.
    for (const hit of p.hits.slice(firstHit)) {
      const end = Math.min(bottom, hit.y + hit.h);
      hit.y = Math.max(hit.y, top);
      hit.h = end - hit.y;
    }
    if (max > 0) {
      const track = viewport - 2 * gap;
      const thumb = Math.max(28, (track * viewport) / (max + viewport));
      const start = top + gap + ((track - thumb) * this.offset) / max;
      const sx = x + w - gap / 2;
      p.line(sx, top + gap, sx, bottom - gap, "#160e0a", 3);
      p.line(sx, start, sx, start + thumb, gold, 3);
    }
    if (!items.length && !letters.length) {
      const cx = x + w / 2,
        cy = (top + bottom) / 2;
      p.frame(cx - 117, cy - 55, 234, 110, "#20120eef", gold, 9);
      p.icon("cargo", cx, cy - 20, 40);
      p.text("Your hold is empty", cx, cy + 22, 24);
    }
    if (market) this.receipt(p, x, bottom, w, footer);
    if (paging) {
      const a = x + 12;
      const b = x + w - 12;
      const cy = bottom + footer / 2;
      const buttonW = 56;
      for (const dir of [-1, 1]) {
        const page = this.cargoPage + dir;
        p.button(
          dir < 0 ? "‹" : "›",
          dir < 0 ? a : b - buttonW,
          cy - 22,
          buttonW,
          44,
          page < 0 || page >= pages
            ? null
            : () => {
                this.order = undefined;
                this.cargoPage = page;
                this.redraw();
              },
        );
      }
      if (b - a > buttonW * 2 + 40)
        label(
          p,
          "Page " + (this.cargoPage + 1) + " / " + pages,
          (a + b) / 2,
          cy,
          16,
          gold,
        );
    }
    if ((x || y) && market) p.frame(x, y, w, h, "transparent", gold, 0);
  }
}
