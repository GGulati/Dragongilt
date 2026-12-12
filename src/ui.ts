import { Market } from "./market";
import type { Cue } from "./audio";
import { Control } from "@babylonjs/gui/2D/controls/control";
import { Paint, gold, cream, ink, type Hit, type Icon } from "./paint";
import { atlas } from "./atlas";
import {
  type Game,
  type Port,
  rations,
  livestock,
  load,
  capacity,
  date,
  sky,
  provision,
  workAtRoost,
  travel,
} from "./game";

const panels = ["Market", "Cargo", "Dragon", "Journal", "Settings"] as const;
type Panel = (typeof panels)[number];
export type View = Panel | "Harbor" | "Atlas";

export class Interface extends Control {
  view: View = "Harbor";
  private destination: Port | null = null;
  hover = "";
  hits: Hit[] = [];
  lostSave = false;
  page = 0;
  private market: Market;
  ticketKey(key: string) {
    return this.market.key(key);
  }
  constructor(
    public game: Game,
    private change: () => void,
    private play: (cue: Cue) => void,
    private navigate: (view: View) => void,
  ) {
    super("Harbor interface");
    this.market = new Market(game, () => this.redraw(), change, play);
    this.isHitTestVisible = false;
    this.isPointerBlocker = false;
  }
  redraw() {
    this.markAsDirty();
  }
  open(view: View) {
    this.market.reset();
    this.hover = "";
    this.page = 0;
    if (view === "Atlas") this.destination = null;
    if (view !== "Harbor") this.play("open");
    this.navigate(view);
  }
  override _draw(context: Parameters<Control["_draw"]>[0]) {
    const c = context as CanvasRenderingContext2D;
    const w = this._currentMeasure.width,
      h = this._currentMeasure.height;
    const ratio = Math.min(
      w / 340,
      h / 340,
      (w / document.querySelector("canvas")!.clientWidth) *
        Math.min(1.35, Math.max(1, innerWidth / 1450)),
    );
    c.save();
    c.scale(ratio, ratio);
    const p = new Paint(c, w / ratio, h / ratio, this.hover);
    if (this.view === "Atlas") {
      atlas(
        p,
        this.game,
        this.destination,
        (d) => {
          this.destination = d;
          this.play("tick");
          this.redraw();
        },
        (port) => {
          if (travel(this.game, port)) {
            this.play("depart");
            this.change();
            this.open("Harbor");
          }
        },
        () => this.open("Harbor"),
        (port) => {
          if (provision(this.game, port)) {
            this.play("buy");
            this.change();
          }
        },
        (port) => {
          if (workAtRoost(this.game, port)) {
            this.play("work");
            this.change();
          }
        },
        () => this.open("Market"),
      );
    } else {
      this.harbor(p);
      if (this.view !== "Harbor") {
        p.hits = [];
        this.panel(p, this.view);
      }
    }
    if (this.lostSave)
      p.text("Storage unavailable · progress is temporary", p.w / 2, 95, 16);
    this.hits = p.hits;
    c.restore();
  }
  private harbor(p: Paint) {
    const { w, h, c } = p,
      g = this.game;
    const mobile = w < 730,
      compact = h < 520,
      margin = mobile ? 19 : Math.round(w * 0.041);
    const top = compact ? 34 : mobile ? 40 : 53;
    const grad = c.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#060914e8");
    grad.addColorStop(0.105, "#09101b77");
    grad.addColorStop(0.24, "#111b2a00");
    grad.addColorStop(0.56, "#07112100");
    grad.addColorStop(0.84, "#060d1cc4");
    grad.addColorStop(1, "#050b16ff");
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    c.shadowColor = "#000a";
    c.shadowBlur = 6;
    c.shadowOffsetY = 2;
    const mark = mobile ? 35 : compact ? 39 : 53;
    const mx = margin + mark / 2;
    p.ring(mx, top, mark / 2, gold, "#0a13229c");
    p.icon("dragon", mx, top, mark * 0.75);
    p.diamond(mx, top + mark / 2, 5);
    p.diamond(mx, top - mark / 2, 5);
    p.text(
      "Dragongilt",
      margin + mark + (mobile ? 9 : 15),
      top + 2,
      mobile ? 17 : compact ? 22 : 28,
      cream,
      "left",
      "Cinzel",
      mobile ? 1 : 2.6,
      600,
    );
    const toggle = () => {
      g.muted = !g.muted;
      this.change();
    };
    const tools: [Icon, () => void][] = [
      ["settings", () => this.open("Settings")],
      [g.muted ? "mute" : "sound", toggle],
    ];
    tools.forEach(([icon, run], i) => {
      const x = w - margin - 18 - i * (mobile ? 42 : 53);
      const hot = p.hit(icon, x - 21, top - 23, 42, 46, run);
      p.ring(
        x,
        top,
        mobile ? 17 : 20,
        hot ? cream : "#e1bd79a8",
        hot ? "#59472e" : "#0b14229e",
      );
      p.icon(icon, x, top, mobile ? 18 : 21, cream);
    });
    const ry = mobile ? top + 43 : top;
    const start = mobile ? margin + 10 : w - margin - (w < 860 ? 325 : 368);
    const lw = mobile ? (w < 370 ? 94 : 106) : 111;
    p.icon("coin", start, ry, 22);
    p.text(
      "£" + g.cash.toLocaleString("en-GB"),
      start + 18,
      ry + 2,
      mobile ? 19 : 22,
      cream,
      "left",
    );
    p.line(start + lw - 21, ry - 10, start + lw - 21, ry + 10, "#eaca8688");
    p.icon("cargo", start + lw + 2, ry, 21);
    p.text(
      load(g) + " / " + capacity + " lb",
      start + lw + 20,
      ry + 2,
      mobile ? 18 : 20,
      cream,
      "left",
    );
    if (w >= 980 || mobile) {
      const sx = mobile ? w - margin - 79 : start - 106;
      p.icon("Rations", sx, ry, 19);
      p.text(String(g.cargo[rations]), sx + 14, ry + 1, 18, cream, "left");
      p.icon("Livestock", sx + 48, ry, 19);
      p.text(String(g.cargo[livestock]), sx + 62, ry + 1, 18, cream, "left");
      if (this.view === "Harbor")
        p.hit("Provisions", sx - 11, ry - 19, 100, 38, () =>
          this.open("Cargo"),
        );
    }
    if (this.view === "Harbor")
      p.hit("Load", start + lw - 12, ry - 18, 125, 36, () =>
        this.open("Cargo"),
      );
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    const bottom = compact ? 18 : mobile ? 24 : 44;
    const loc = mobile ? h - bottom - 104 : h - bottom;
    c.shadowColor = "#080606";
    c.shadowBlur = 12;
    const size = compact ? 44 : mobile ? 54 : w < 1000 ? 56 : 78;
    p.text(g.port, margin - 2, loc - size * 0.81, size, cream, "left");
    const y = loc - 1;
    p.icon(g.port === "Colombo" ? "moon" : "sun", margin + 12, y, 23);
    p.small(sky[g.port], margin + 34, y + 1, 14, gold, "left", 1.6);
    const dx = margin + { Bombay: 96, Goa: 125, Colombo: 134 }[g.port];
    p.diamond(dx, y, 5);
    p.text(date(g), dx + 16, y + 1, 20, cream, "left");
    c.shadowBlur = 0;
    const bw = mobile ? Math.min(162, w * 0.39) : w < 1000 ? 178 : 222,
      bh = mobile ? 56 : compact ? 54 : 66;
    const bx = w - margin - bw,
      by = h - bottom - bh + (compact ? 3 : 8);
    const gap = mobile
      ? (bx - margin - 7) / 3
      : Math.min(102, (bx - margin - 266) / 3.5);
    const cy = by + bh / 2 - (mobile ? 9 : 12);
    const actions: [Icon, Panel][] = [
      ["market", "Market"],
      ["cargo", "Cargo"],
      ["journal", "Journal"],
    ];
    actions.forEach(([key, name], i) => {
      const x = mobile ? margin + gap * (i + 0.43) : bx - gap * (3.1 - i);
      const hot = p.hit(name, x - gap / 2, cy - 29, gap, 79, () =>
        this.open(name),
      );
      const r = mobile ? 21 : compact ? 22 : 27;
      p.ring(
        x,
        cy,
        r,
        hot ? cream : "#eac483ce",
        hot ? "#54422f" : "#101826d9",
      );
      p.ring(x, cy, r - 3, "#dcaf6544");
      p.icon(key, x, cy, r, hot ? cream : gold);
      p.text(
        name,
        x,
        cy + r + 16,
        mobile ? 15 : 18,
        cream,
        "center",
        "EB Garamond",
        0.35,
      );
    });
    const hot = p.hit("Atlas", bx, by, bw, bh, () => this.open("Atlas"));
    const fill = c.createLinearGradient(0, by, 0, by + bh);
    fill.addColorStop(0, hot ? "#ffedbd" : "#f7d99f");
    fill.addColorStop(0.5, hot ? "#fbd591" : "#e7bf79");
    fill.addColorStop(1, "#c59046");
    p.frame(bx - 3, by - 3, bw + 6, bh + 6, "#16171b", gold, 10);
    p.frame(bx, by, bw, bh, fill, "#fff0be", 8);
    p.frame(bx + 4, by + 4, bw - 8, bh - 8, "transparent", "#81582a", 6);
    p.icon("compass", bx + bw * 0.19, by + bh / 2, bw * 0.188, "#3f2917");
    p.text(
      "Open Atlas",
      bx + bw * 0.61,
      by + bh / 2 + 1,
      mobile ? 14 : w < 1000 ? 16 : 19,
      "#322012",
      "center",
      "Cinzel",
      mobile ? 0 : 0.5,
      600,
    );
    // Companion interaction follows the painting's eye through portrait crops.
    const scale = Math.max(w / 1672, h / 941),
      cx = Math.min(955, 1672 - w / scale / 2),
      cy0 = Math.min(471, 941 - h / scale / 2);
    const ex = w / 2 + (962 - cx) * scale,
      ey = h / 2 + (226 - cy0) * scale;
    const ax = Math.max(margin + 47, ex - 44 * scale),
      ay = Math.max(top + (mobile ? 96 : 69), ey + 175 * scale);
    const glow = p.hit("Dragon", ax - 62, ay - 24, 124, 48, () =>
      this.open("Dragon"),
    );
    if (ey > top + 45)
      p.hit(
        "Asha",
        ex - 119 * scale,
        ey - 45 * scale,
        255 * scale,
        143 * scale,
        () => this.open("Dragon"),
      );
    if (!compact || ey > top + 45) {
      p.frame(
        ax - 47,
        ay - 14,
        94,
        28,
        glow ? "#503b2c" : "#0b1421dc",
        gold,
        6,
      );
      p.diamond(ax - 47, ay, 9);
      p.diamond(ax + 47, ay, 9);
      p.text("Asha", ax, ay + 1, 16, cream, "center", "Cinzel", 1, 600);
    }
  }
  private panel(p: Paint, name: Panel) {
    const { w, h, c } = p,
      g = this.game;
    const trading = name === "Cargo" || name === "Market";
    const pw = Math.min(525, w - 24),
      ph = Math.min(trading ? 542 : 466, h - 18),
      x = (w - pw) / 2,
      y = (h - ph) / 2;
    const left = x + 21,
      right = x + pw - 21,
      mid = w / 2;
    c.fillStyle = "#030814a8";
    c.fillRect(0, 0, w, h);
    const close = () =>
      this.market.title ? this.market.cancel() : this.open("Harbor");
    p.hit("Backdrop", 0, 0, w, h, close);
    p.hit("Panel", x, y, pw, ph, () => {});
    const bg = c.createLinearGradient(0, y, 0, y + ph);
    bg.addColorStop(0, "#202e40");
    bg.addColorStop(1, "#0a121f");
    p.frame(x, y, pw, ph, bg, gold, 14);
    p.frame(x + 6, y + 6, pw - 12, ph - 12, "transparent", "#ad8f5c77", 10);
    const head = trading && ph < 414 ? 49 : 63;
    const title = this.market.title ?? (name === "Dragon" ? "Asha" : name);
    const titleSize = pw < 370 || head < 55 ? 26 : 32;
    const icon = this.market.item;
    const titleX = mid + (icon ? titleSize * 0.65 : 0);
    p.text(title, titleX, y + head / 2 + 3, titleSize);
    if (icon)
      p.icon(
        icon,
        mid - c.measureText(title).width / 2 - 5,
        y + head / 2,
        titleSize,
      );

    p.icon("close", right - 11, y + head / 2, 23);
    p.hit("Close", right - 36, y + head / 2 - 23, 48, 46, close);
    p.line(left, y + head, right, y + head, "#b18c54a8");
    p.diamond(mid, y + head, 7);
    if (trading) {
      this.market.draw(p, name === "Market", left, right, y, ph);
    } else if (name === "Settings") {
      p.button(
        "Sound  ·  " + (g.muted ? "off" : "on"),
        left,
        y + 86,
        right - left,
        46,
        () => {
          g.muted = !g.muted;
          this.change();
        },
      );
      p.button(
        "Motion  ·  " + (g.still ? "reduced" : "full"),
        left,
        y + 146,
        right - left,
        46,
        () => {
          g.still = !g.still;
          this.change();
        },
      );
      p.text(
        this.lostSave ? "Temporary session" : "Autosave on this device",
        mid,
        y + ph - 73,
        19,
        gold,
      );
      p.text("Dragongilt    ·    The Monsoon Trade", mid, y + ph - 40, 16);
    } else if (name === "Journal") {
      p.small(date(g), mid, y + 90);
      const lines = g.log.length
        ? g.log
        : [
            "Our first voyage",
            "Buy indigo in Bombay.",
            "Sell it in Goa for a profit.",
            "Bring pepper home to Bombay.",
            "Pack one lot of each food per day.",
          ];
      lines.forEach((s, i) =>
        p.text(s, mid, y + 120 + (i * (ph - 151)) / 5, pw < 390 ? 17 : 21),
      );
    } else {
      const advice = {
        Bombay: [
          "The dyers of Goa pay well",
          "for Bombay indigo. Buy a few",
          "lots before we leave.",
        ],
        Goa: [
          "Here, pepper costs almost",
          "half what it does in Bombay.",
          "I can smell it from the roost.",
        ],
        Colombo: [
          "Ask for cinnamon, Captain.",
          "A single chest will cover",
          "most of the flight home.",
        ],
      };
      const lines = this.page
        ? advice[g.port]
        : [
            "My eggshell is in that chest.",
            "Your creditors can have the gold.",
            "The shell belongs to me.",
          ];
      p.small("Indigo dragon  ·  Companion", mid, y + 90, 12);
      lines.forEach((s, i) =>
        p.text(s, mid, y + ph * 0.49 + (i - 1) * 28, pw < 375 ? 18 : 22),
      );
      p.button(
        this.page ? "Return to port" : "Ask about trade",
        left,
        y + ph - 74,
        right - left,
        47,
        () => {
          if (this.page) this.open("Harbor");
          else {
            this.page++;
            this.redraw();
          }
        },
        true,
      );
    }
  }
}
