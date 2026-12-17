import { Mail } from "./mail";
import { entrusted } from "./freight";
import { average, margin, orderTotal } from "./economy";
import { ledger, type Page } from "./ledger";
import {
  goods,
  money,
  holdLabel,
  date,
  quote,
  limit,
  trade,
  provision,
  capacity,
  weight,
  load,
  rations,
  goats,
  route,
  type Game,
  type Port,
} from "./game";
import { GoodsArt, Paint, cream, gold, ink } from "./paint";
import type { Cue } from "./audio";

type Order = { i: number; sell: boolean; quantity: number };
const daysLabel = (n: number) => n + " day" + (n === 1 ? "" : "s");
const brown = "#342320",
  dark = "#39231a",
  mint = "#a9e1c7",
  coral = "#ffac85";
const rule = "#dabb7d66";

// Allow a tap, then count individual lots faster after the tenth lot.
function heldLots(elapsed: number) {
  if (elapsed < 440) return 1;
  const elapsedSinceRepeat = elapsed - 440;
  const firstEight = 8 * 165;
  if (elapsedSinceRepeat < firstEight)
    return 2 + Math.floor(elapsedSinceRepeat / 165);
  return 10 + Math.floor((elapsedSinceRepeat - firstEight) / 90);
}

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
  private report?: Page;
  private undoState?: Pick<Game, "cash" | "cargo" | "log" | "books">;
  private skyline = new Image();
  private port?: Port;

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
    this.skyline.onload = redraw;
  }

  reset() {
    this.mail.reset();
    this.report = undefined;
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
    this.undoState = before;
    this.play(cue);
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
    const id = action + " " + goods[i];
    if (max)
      p.hits.push({
        id,
        x,
        y,
        w,
        h,
        hold: (elapsed) => {
          const quantity = Math.min(max, heldLots(elapsed));
          if (this.order?.quantity === quantity) return;
          if (this.order) this.play("tick");
          this.order = { i, sell, quantity };
          this.redraw();
        },
        cancel: () => {
          this.order = undefined;
          this.redraw();
        },
        run: () => {
          const order = this.order;
          this.order = undefined;
          if (order)
            this.transact(
              () => trade(this.game, i, sell, order.quantity),
              sell ? "sell" : "buy",
            );
        },
      });
    const selected = this.order?.i === i && this.order.sell === sell;
    const hot = p.hover === id;
    const fill = !max
      ? "#e1c699"
      : selected
        ? "#224f48"
        : sell
          ? hot
            ? "#fff0c8"
            : "#f8dfad"
          : hot
            ? "#954d31"
            : "#733e2c";
    p.frame(
      x,
      y,
      w,
      h,
      fill,
      selected ? "#bbffdb" : max ? "#a17748" : "#c8aa7f",
      4,
    );
    if (!max) {
      p.c.save();
      p.c.globalAlpha *= 0.6;
    }
    const text = selected
      ? "× " + this.order!.quantity
      : !sell && !this.game.books.stock[this.game.port][i]
        ? "Sold out"
        : action + " " + money(unit);
    label(
      p,
      text,
      x + w / 2,
      y + h / 2,
      w < 77 ? 13 : w < 95 ? 15 : 17,
      !max ? dark : selected || !sell ? cream : "#683621",
    );
    if (!max) p.c.restore();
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
    const paper = p.c.createLinearGradient(0, y, 0, y + h);
    paper.addColorStop(0, "#fae7c1");
    paper.addColorStop(0.65, "#f5deae");
    paper.addColorStop(1, "#d5ad76");
    p.frame(x, y, w, h, paper, "#8f6235", 7);
    p.frame(x + 4, y + 4, w - 8, h - 8, "transparent", "#ac7b4899", 4);
    const inset = h < 105 ? 4 : 7;
    const bh = Math.min(h - 26, Math.max(44, Math.min(50, h * 0.22)));
    const body = market ? h - bh - inset : h;
    if (market) {
      const bw = (w - inset * 2 - 4) / 2;
      this.price(p, i, false, x + inset, y + body, bw, bh);
      this.price(p, i, true, x + w - inset - bw, y + body, bw, bh);
    }
    if (body < 46) {
      // Very short windows have space for a single caption above the prices.
      const r = Math.min(14, body / 2 - 4);
      this.art.draw(p, i, x + r + 9, y + body / 2, r);
      p.text(goods[i], x + 2 * r + 17, y + body / 2, 17, dark, "left");
      if (n) label(p, "× " + n, x + w - 10, y + body / 2, 14, dark, "right");
      return;
    }
    const compact = body < 88;
    const radius = compact
      ? Math.min(28, body / 2 - 8, w * 0.15)
      : Math.min((body - 52) / 2, w * 0.275);
    const cx = compact ? x + radius + 11 : center,
      cy = compact ? y + body / 2 : y + (body - 36) / 2;
    this.art.draw(p, i, cx, cy, radius);
    const infoX = compact ? cx + radius + 8 : center;
    const infoY = compact ? cy : y + body - 23;
    const align = compact ? "left" : "center";
    const active = this.order?.i === i ? this.order : null;
    const total = weight[i] * n;
    const stock = this.game.books.stock[this.game.port][i];
    const locked = entrusted(this.game, i);
    const meta = locked
      ? (market ? stock + " left" : total + " kg") +
        (n > locked && !compact ? " · " + (n - locked) + " yours" : "") +
        " · " +
        locked +
        " freight"
      : market
        ? weight[i] + " kg  ·  " + stock + (compact ? " left" : " in port")
        : total +
          " kg  ·  Avg " +
          money(Math.round(10 * average(this.game, i)) / 10);
    const amount = active
      ? "× " +
        active.quantity +
        "   " +
        money(orderTotal(this.game, i, active.sell, active.quantity))
      : meta;
    p.text(
      goods[i],
      infoX,
      infoY - (compact ? 8 : 9),
      compact ? (w < 177 ? 16 : 18) : w < 210 ? 22 : 25,
      dark,
      align,
    );
    label(
      p,
      amount,
      infoX,
      infoY + 10,
      compact ? 12 : w < 200 ? 14 : 16,
      active ? "#17544b" : "#664126",
      align,
    );
    if (n) {
      const bw = compact ? 30 : Math.min(44, w * 0.21);
      const underIcon = compact && w < 202;
      const bx = underIcon ? cx - bw / 2 : x + w - bw - 9,
        by = underIcon ? cy + radius - 13 : y + 10;
      const badgeHeight = compact ? 16 : 24;
      p.frame(bx, by, bw, badgeHeight, "#523322", "#ac7444", 4);
      label(p, "× " + n, bx + bw / 2, by + badgeHeight / 2, compact ? 12 : 15);
    }
  }

  private banner(
    p: Paint,
    market: boolean,
    to: Port | null,
    x: number,
    y: number,
    w: number,
    h: number,
    close: () => void,
  ) {
    const { c } = p;
    const g = this.game;
    if (this.port !== g.port) {
      this.port = g.port;
      this.skyline.crossOrigin = "anonymous";
      this.skyline.src = "./" + g.port.toLowerCase() + ".webp";
    }
    if (this.skyline.complete && this.skyline.naturalWidth) {
      const crop = Math.min(941, (h / w) * 1672);
      c.drawImage(
        this.skyline,
        0,
        Math.max(0, 226 - crop / 2),
        1672,
        crop,
        x,
        y,
        w,
        h,
      );
    }
    const shade = c.createLinearGradient(x, y, x + w, y);
    shade.addColorStop(0, "#0b0d19f2");
    shade.addColorStop(0.6, "#110f1730");
    shade.addColorStop(1, "#110f1755");
    c.fillStyle = shade;
    c.fillRect(x, y, w, h);
    const title = market ? "Market" : "Cargo";
    const location = to
      ? g.port + " → " + to + " · " + daysLabel(route(g, to).days)
      : g.port + "  ·  " + date(g);
    c.shadowColor = "#090b0e";
    c.shadowBlur = 5;
    if (h >= 56) {
      p.small(
        location,
        x + 17,
        y + h * 0.26,
        h < 75 ? 11 : 13,
        cream,
        "left",
        1.25,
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
        x + 98,
        y + h / 2,
        14,
        cream,
        "left",
      );
    }
    c.shadowBlur = 0;
    const right = x + w - 27,
      cy = y + Math.min(h / 2, 29);
    const bookX = right - 105;
    const over = p.hit("Ledger", bookX, cy - 22, 80, 44, () => {
      this.report = "Prices";
      this.play("open");
      this.redraw();
    });
    p.frame(bookX, cy - 17, 80, 34, over ? "#663e2a" : "#1a191bec", gold, 6);
    p.icon("journal", bookX + 16, cy, 16);
    label(p, "Ledger", bookX + 49, cy, 15, cream);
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
    const cargo = market ? holdLabel(g) : capacity - load(g) + " kg free";
    const days = Math.min(g.cargo[rations], g.cargo[goats]);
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
    const slots = trip?.days ?? Math.max(4, g.cargo[rations], g.cargo[goats]);
    [rations, goats].forEach((i, j) => {
      const n = g.cargo[i],
        left = x + 16 + j * (w / 2 - 6),
        color = n < (trip?.days ?? 1) ? coral : mint;
      const ty = y + h * 0.63;
      label(
        p,
        i === rations ? "Crew rations" : "Asha’s goats",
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
    if (this.order) {
      const { i, sell, quantity } = this.order;
      const price = money(orderTotal(this.game, i, sell, quantity));
      const text =
        (sell ? "Sell " : "Buy ") + quantity + " × " + goods[i] + " · " + price;
      p.text(text, mid, cy - 9, 19, cream);
      const profit = sell ? margin(this.game, i, quantity) : 0;
      label(
        p,
        sell
          ? "Slide off to cancel  ·  " +
              (profit < 0 ? "Loss " : "Profit ") +
              money(Math.abs(profit))
          : "Release to trade  ·  Slide off to cancel",
        mid,
        cy + 11,
        14,
        gold,
      );
    } else if (this.undoState) {
      const profit = this.game.books.realized - this.undoState.books.realized;
      const sold = this.game.cargo.some((n, i) => n < this.undoState!.cargo[i]);
      p.text(
        this.game.log[0],
        x + 16,
        cy - (sold ? 9 : 0),
        w < 370 ? 16 : 18,
        mint,
        "left",
        "EB Garamond",
        0,
        400,
        w - 118,
      );
      if (sold)
        label(
          p,
          (profit < 0 ? "Realized loss " : "Realized profit ") +
            money(Math.abs(profit)),
          x + 16,
          cy + 11,
          14,
          profit < 0 ? coral : gold,
          "left",
        );
      p.button("Undo", x + w - 94, cy - 21, 80, 42, () => {
        if (!this.undoState) return;
        Object.assign(this.game, this.undoState);
        this.reset();
        this.play("tick");
        this.change();
      });
    } else {
      p.diamond(mid - 142, cy, 5);
      p.diamond(mid + 142, cy, 5);
      p.text("Tap for one  ·  Hold for more", mid, cy, 20, gold);
    }
  }

  private manifest(p: Paint, to: Port | null, y: number, w: number, h: number) {
    const g = this.game,
      mid = p.w / 2,
      cy = y + h / 2;
    const trip = to ? route(g, to) : null;
    const needs = [];
    if (trip?.crew)
      needs.push(trip.crew + " ration" + (trip.crew === 1 ? "" : "s"));
    if (trip?.dragon)
      needs.push(trip.dragon + " goat" + (trip.dragon === 1 ? "" : "s"));
    const status = needs.length
      ? "Short by " + needs.join(" and ")
      : to
        ? "Provisioned for " + to
        : "Food for " + daysLabel(Math.min(g.cargo[rations], g.cargo[goats]));
    const large = h > 108;
    const span = Math.min(w - 54, 354);
    if (h > 190) p.icon("cargo", mid, cy - 65, 40);
    p.text(
      holdLabel(g) + " aboard",
      mid,
      cy - (large ? 14 : 9),
      large ? 25 : 18,
      gold,
    );
    if (large) {
      p.line(mid - span / 2, cy + 10, mid + span / 2, cy + 10, "#140d0d", 6);
      p.line(
        mid - span / 2,
        cy + 10,
        mid - span / 2 + (span * load(g)) / capacity,
        cy + 10,
        gold,
        6,
      );
    }
    label(
      p,
      status,
      mid,
      cy + (large ? 36 : 11),
      large ? 18 : 15,
      needs.length ? coral : cream,
    );
  }

  draw(p: Paint, market: boolean, to: Port | null, close: () => void) {
    if (!market && this.mail.draw(p, this.game)) return;
    if (this.report) {
      ledger(p, this.game, this.report, (page) => {
        this.report = page;
        this.play("tick");
        this.redraw();
      });
      return;
    }
    const columns = p.w >= 540 ? 3 : 2;
    const w = Math.min(p.w, columns === 3 ? 780 : 490),
      h = Math.min(p.h, columns === 3 ? 784 : 906);
    const x = (p.w - w) / 2,
      y = (p.h - h) / 2;
    const compact = h < 550;
    const gap = compact ? 5 : w > 500 ? 12 : 8;
    const head = compact ? 44 : Math.min(112, Math.max(58, h * 0.22 - 82));
    const info = compact ? 76 : h < 700 ? 86 : 102;
    const footer = compact ? 46 : h < 700 ? 50 : 60;
    const letters = market ? [] : this.mail.letters(this.game);
    const mailH = letters.length ? (compact ? 48 : 62) : 0;
    const top = y + head + info + mailH,
      bottom = y + h - footer;
    const items = goods
      .map((_, i) => i)
      .filter((i) => market || this.game.cargo[i]);
    const rows = Math.max(1, Math.ceil(items.length / columns));
    const cw = (w - gap * (columns + 1)) / columns;
    const ch = Math.min((bottom - top - gap * (rows + 1)) / rows, cw * 1.08);
    p.c.fillStyle = "#0b0909a6";
    p.c.fillRect(0, 0, p.w, p.h);
    p.hit("Backdrop", 0, 0, p.w, p.h, close);
    p.hit("Panel", x, y, w, h, () => {});
    p.c.fillStyle = brown;
    p.c.fillRect(x, y, w, h);
    this.banner(p, market, to, x, y, w, head, close);
    this.supplies(p, market, to, x, y + head, w, info);
    if (mailH) this.mail.banner(p, letters, x, top - mailH, w, mailH);
    p.line(x + 12, top, x + w - 12, top, rule);
    items.forEach((i, index) => {
      const left = x + gap + (index % columns) * (cw + gap);
      const rowY = top + gap + Math.floor(index / columns) * (ch + gap);
      this.card(p, i, market, left, rowY, cw, ch);
    });
    if (!items.length && !letters.length) {
      p.icon("cargo", p.w / 2, (top + bottom) / 2 - 23, 40);
      p.text("Your hold is empty", p.w / 2, (top + bottom) / 2 + 22, 24);
    }
    if (market) this.receipt(p, x, bottom, w, footer);
    else {
      const end = items.length ? top + rows * (ch + gap) + gap : bottom;
      this.manifest(p, to, end, w, y + h - end);
    }
    if (x || y) p.frame(x, y, w, h, "transparent", gold, 0);
  }
}
